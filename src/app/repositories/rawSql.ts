import { param } from '@prisma/orm-postgres/runtime'
import { getDb } from '../../config/postgres'

// Composable raw SQL for the Prisma 8 raw lane (db.raw.sql), which has no nested fragments
// or implicit parameter typing. Replaces Prisma 7's Prisma.sql / Prisma.raw helpers.

const CODEC = {
  int4: 'pg/int4@1',
  int8: 'pg/int8@1',
  float8: 'pg/float8@1',
  text: 'pg/text@1',
  timestamp: 'pg/timestamp-date@1',
} as const

type SqlFragment = { strings: string[]; values: unknown[] }
type RowSpec = Record<string, string | { codecId: string; nullable?: boolean }>

function isFragment(value: unknown): value is SqlFragment {
  return typeof value === 'object' && value !== null && 'strings' in value && 'values' in value
}

function toParam(value: unknown): unknown {
  if (value instanceof Date) return param(value, { codecId: CODEC.timestamp })
  if (typeof value === 'number' && Number.isInteger(value)) return param(value, { codecId: CODEC.int4 })
  if (typeof value === 'string') return param(value, { codecId: CODEC.text })
  throw new Error(`Unsupported raw SQL parameter ${JSON.stringify(value)}; expected Date, integer or string`)
}

// Trusted SQL text (constants only, never user input).
function trustedSql(text: string): SqlFragment {
  return { strings: [text], values: [] }
}

const emptySql: SqlFragment = trustedSql('')

function sql(literals: TemplateStringsArray, ...interpolations: unknown[]): SqlFragment {
  const strings: string[] = [literals[0]]
  const values: unknown[] = []
  interpolations.forEach((interpolation, index) => {
    const next = literals[index + 1]
    if (!isFragment(interpolation)) {
      values.push(toParam(interpolation))
      strings.push(next)
      return
    }
    strings[strings.length - 1] += interpolation.strings[0]
    strings.push(...interpolation.strings.slice(1))
    values.push(...interpolation.values)
    strings[strings.length - 1] += next
  })
  return { strings, values }
}

// "$1, $2, $3" for a list of integers, e.g. `room IN (${intList(ids)})`.
function intList(ids: number[]): SqlFragment {
  if (ids.length === 0) throw new Error('intList requires at least one id; got an empty list')
  const strings = ['', ...ids.slice(1).map(() => ', '), '']
  return { strings, values: ids.map((id) => toParam(id)) }
}

async function queryRows<Row>(fragment: SqlFragment, rowSpec: RowSpec): Promise<Row[]> {
  const db: any = getDb()
  const literals: any = [...fragment.strings]
  literals.raw = [...fragment.strings]
  const plan = db.raw
    .sql(literals, ...fragment.values)
    .returnsRow(rowSpec)
    .build()
  return (await db.query(plan)) as Row[]
}

export { sql, trustedSql, emptySql, intList, queryRows, CODEC }
export type { SqlFragment, RowSpec }
