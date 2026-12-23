// Integration tests for the raw SQL composer. Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { sql, trustedSql, emptySql, intList, queryRows, CODEC } from './rawSql'
import { connectPostgres, disconnectPostgres } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('rawSql', () => {
  beforeAll(async () => {
    await connectPostgres()
  })

  afterAll(async () => {
    await disconnectPostgres()
  })

  it('binds integer, string and Date parameters', async () => {
    const day = new Date('2024-03-05T10:00:00Z')
    const rows = await queryRows<{ n: number; s: string; y: string }>(
      sql`SELECT ${5}::int AS n, ${'abc'}::text AS s, TO_CHAR(${day}::timestamp, 'YYYY-MM-DD"T"HH24') AS y`,
      { n: CODEC.int4, s: CODEC.text, y: CODEC.text },
    )
    expect(rows).toEqual([{ n: 5, s: 'abc', y: '2024-03-05T10' }])
  })

  it('flattens nested fragments, trusted text, empty fragments and id lists', async () => {
    const filter = sql`AND x IN (${intList([2, 3])})`
    const rows = await queryRows<{ n: number }>(
      sql`SELECT COUNT(*)::int AS n FROM generate_series(1, 5) AS x WHERE ${trustedSql('x > 1')} ${filter} ${emptySql}`,
      { n: CODEC.int4 },
    )
    expect(rows).toEqual([{ n: 2 }])
  })

  it('throws with the offending value for an unsupported parameter', () => {
    expect(() => sql`SELECT ${1.5}`).toThrow(/Unsupported raw SQL parameter 1.5/)
  })

  it('throws for an empty id list', () => {
    expect(() => intList([])).toThrow(/empty list/)
  })
})
