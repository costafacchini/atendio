import { and, or, not } from '@prisma/orm-postgres/orm-client'

type RowField = any
type Row = Record<string, RowField>
// The ORM does not export its condition type, so conditions stay opaque here.
type Condition = any
type Predicate = (row: Row) => Condition
type WhereInput = Record<string, unknown>

const LOGICAL_KEYS = { or: 'OR', and: 'AND', not: 'NOT' } as const
const INSENSITIVE_MODE = 'insensitive'
const MODE_KEY = 'mode'

// Prisma 7 operators and the legacy Mongo-style spellings still used by callers map to one field method.
const COMPARISON_METHODS: Record<string, string> = {
  gt: 'gt',
  $gt: 'gt',
  gte: 'gte',
  $gte: 'gte',
  lt: 'lt',
  $lt: 'lt',
  lte: 'lte',
  $lte: 'lte',
}
const LIST_METHODS: Record<string, string> = { in: 'in', $in: 'in', notIn: 'notIn', $nin: 'notIn' }
const EQUALS_KEYS = ['equals', '$eq']
const NOT_EQUALS_KEYS = ['not', '$ne']
const TEXT_PATTERNS: Record<string, (text: string) => string> = {
  contains: (text) => `%${text}%`,
  startsWith: (text) => `${text}%`,
  endsWith: (text) => `%${text}`,
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)
}

function isOperatorObject(value: unknown): value is Record<string, unknown> {
  if (!isPlainObject(value)) return false
  const keys = Object.keys(value)
  return keys.length > 0 && keys.every((key) => isKnownOperator(key))
}

function isKnownOperator(key: string): boolean {
  return (
    key in COMPARISON_METHODS ||
    key in LIST_METHODS ||
    key in TEXT_PATTERNS ||
    key === MODE_KEY ||
    EQUALS_KEYS.includes(key) ||
    NOT_EQUALS_KEYS.includes(key)
  )
}

function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`)
}

function coerceForeignKey(value: unknown, isForeignKey: boolean): unknown {
  if (!isForeignKey || value === null || value === undefined || typeof value === 'number') return value
  return parseInt(String(value), 10)
}

function textCondition(field: RowField, operator: string, text: unknown, insensitive: boolean): Condition {
  const pattern = TEXT_PATTERNS[operator](escapeLikePattern(String(text)))
  return insensitive ? field.ilike(pattern) : field.like(pattern)
}

function operatorConditions(field: RowField, operators: Record<string, unknown>, isForeignKey: boolean): Condition[] {
  const insensitive = operators[MODE_KEY] === INSENSITIVE_MODE
  const conditions: Condition[] = []
  for (const [operator, raw] of Object.entries(operators)) {
    if (operator === MODE_KEY || raw === undefined) continue
    if (operator in TEXT_PATTERNS) conditions.push(textCondition(field, operator, raw, insensitive))
    else if (operator in LIST_METHODS) {
      const list = (raw as unknown[]).map((item) => coerceForeignKey(item, isForeignKey))
      conditions.push(field[LIST_METHODS[operator]](list))
    } else if (operator in COMPARISON_METHODS) conditions.push(field[COMPARISON_METHODS[operator]](raw))
    else if (NOT_EQUALS_KEYS.includes(operator)) conditions.push(field.neq(coerceForeignKey(raw, isForeignKey)))
    else conditions.push(field.eq(coerceForeignKey(raw, isForeignKey)))
  }
  return conditions
}

function fieldConditions(row: Row, key: string, value: unknown, fks: string[]): Condition[] {
  const field = row[key] // the ORM row proxy throws for an unknown field name
  const isForeignKey = fks.includes(key)
  if (isOperatorObject(value)) return operatorConditions(field, value, isForeignKey)
  return [field.eq(coerceForeignKey(value, isForeignKey))]
}

function asList<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value]
}

function logicalCondition(key: string, value: unknown, row: Row, fks: string[]): Condition {
  const subWheres = asList(value as WhereInput | WhereInput[])
  if (subWheres.length === 0) {
    throw new Error(`Empty ${key} list in where clause: ${JSON.stringify(value)}; expected at least one condition`)
  }
  const built = subWheres.map((sub) => conditionsFor(sub, row, fks))
  if (key === LOGICAL_KEYS.or) return or(...built.map((conditions) => and(...conditions)))
  if (key === LOGICAL_KEYS.and) return and(...built.flat())
  return and(...built.map((conditions) => not(and(...conditions))))
}

function conditionsFor(params: WhereInput, row: Row, fks: string[]): Condition[] {
  const logicalKeys = Object.values(LOGICAL_KEYS) as string[]
  const conditions: Condition[] = []
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue
    if (logicalKeys.includes(key)) conditions.push(logicalCondition(key, value, row, fks))
    else conditions.push(...fieldConditions(row, key, value, fks))
  }
  return conditions
}

// Translates a Prisma 7 style where object into a Prisma 8 predicate. Returns undefined when
// the object holds no conditions (undefined values are skipped, as Prisma 7 did).
function buildPredicate(params: WhereInput = {}, fks: string[] = []): Predicate | undefined {
  const probe = Object.entries(params).filter(([, value]) => value !== undefined)
  if (probe.length === 0) return undefined
  return (row) => and(...conditionsFor(params, row, fks))
}

export { buildPredicate }
export type { Predicate, WhereInput }
