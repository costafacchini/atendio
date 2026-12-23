// Integration tests for the Prisma 7 -> Prisma 8 where translator.
// Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { buildPredicate, WhereInput } from './prismaWhere'
import { connectPostgres, disconnectPostgres, getDb } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('buildPredicate', () => {
  const TOKEN_PREFIX = 'where-spec-'

  const seed = (suffix: string, fields: Record<string, unknown>) =>
    getDb().orm.public.Licensee.create({
      name: suffix,
      apiToken: `${TOKEN_PREFIX}${suffix}`,
      licenseKind: 'demo',
      ...fields,
    } as any)

  const names = async (where: WhereInput, fks: string[] = []) => {
    const predicate = buildPredicate(where, fks)
    const scoped = getDb().orm.public.Licensee.where((row: any) => row.apiToken.like(`${TOKEN_PREFIX}%`))
    const rows = await (predicate ? scoped.where(predicate as any) : scoped).all()
    return rows.map((row: any) => row.name).sort()
  }

  beforeAll(async () => {
    await connectPostgres()
    await getDb()
      .orm.public.Licensee.where((row: any) => row.apiToken.like(`${TOKEN_PREFIX}%`))
      .deleteAll()
    await seed('alpha', { email: 'a@test.com', active: true, financial_player_fee: 10 })
    await seed('beta', { email: null, active: false, financial_player_fee: 20 })
    await seed('gamma', { email: 'g@test.com', active: true, financial_player_fee: 30 })
    await seed('100%_sure', { email: 'p@test.com', active: true, financial_player_fee: 40 })
  })

  afterAll(async () => {
    await getDb()
      .orm.public.Licensee.where((row: any) => row.apiToken.like(`${TOKEN_PREFIX}%`))
      .deleteAll()
    await disconnectPostgres()
  })

  it('returns undefined when the where object has no conditions', () => {
    expect(buildPredicate({})).toBeUndefined()
    expect(buildPredicate({ name: undefined })).toBeUndefined()
  })

  it('matches equality and treats null as IS NULL', async () => {
    expect(await names({ name: 'alpha' })).toEqual(['alpha'])
    expect(await names({ email: null })).toEqual(['beta'])
  })

  it('skips undefined values like Prisma 7 did', async () => {
    expect(await names({ name: 'gamma', email: undefined })).toEqual(['gamma'])
  })

  it('supports in, notIn and not', async () => {
    expect(await names({ name: { in: ['alpha', 'beta'] } })).toEqual(['alpha', 'beta'])
    expect(await names({ name: { notIn: ['alpha', 'beta', '100%_sure'] } })).toEqual(['gamma'])
    expect(await names({ active: { not: true } })).toEqual(['beta'])
  })

  it('supports Prisma and legacy Mongo-style range operators', async () => {
    expect(await names({ financial_player_fee: { gt: 10, lt: 40 } })).toEqual(['beta', 'gamma'])
    expect(await names({ financial_player_fee: { $gte: 30, $lte: 40 } })).toEqual(['100%_sure', 'gamma'])
  })

  it('supports insensitive contains and escapes LIKE wildcards', async () => {
    expect(await names({ name: { contains: 'ALP', mode: 'insensitive' } })).toEqual(['alpha'])
    expect(await names({ name: { contains: 'ALP' } })).toEqual([])
    expect(await names({ name: { contains: '%_' } })).toEqual(['100%_sure'])
    expect(await names({ name: { startsWith: 'ga' } })).toEqual(['gamma'])
    expect(await names({ name: { endsWith: 'ta' } })).toEqual(['beta'])
  })

  it('combines OR, AND and NOT', async () => {
    expect(await names({ OR: [{ name: 'alpha' }, { name: 'beta' }] })).toEqual(['alpha', 'beta'])
    expect(await names({ AND: [{ active: true }, { financial_player_fee: { gt: 10 } }] })).toEqual([
      '100%_sure',
      'gamma',
    ])
    expect(await names({ NOT: { name: 'alpha' }, active: true })).toEqual(['100%_sure', 'gamma'])
    expect(await names({ NOT: { AND: [{ name: 'alpha' }, { active: true }] } })).toEqual(['100%_sure', 'beta', 'gamma'])
  })

  it('throws naming the model and field for an unknown field', () => {
    const predicate = buildPredicate({ nope: 1 })!
    expect(() => getDb().orm.public.Licensee.where(predicate as any)).toThrow(/has no field "nope"/)
  })

  it('throws with the offending value for an empty OR list', () => {
    const predicate = buildPredicate({ OR: [] })!
    expect(() => getDb().orm.public.Licensee.where(predicate as any)).toThrow(/Empty OR list/)
  })
})
