// Integration tests for PrismaTriggerDatabaseRepository.
// Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { PrismaTriggerDatabaseRepository } from './trigger'
import { connectPostgres, disconnectPostgres, getPrismaClient } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('PrismaTriggerDatabaseRepository', () => {
  let licenseeId: number

  beforeAll(async () => {
    await connectPostgres()
    const licensee = await getPrismaClient().licensee.create({
      data: { name: 'Test Licensee', apiToken: 'tok-trigger', licenseKind: 'demo', active: true },
    })
    licenseeId = licensee.id
  })

  afterAll(async () => {
    await getPrismaClient().licensee.deleteMany({ where: { apiToken: 'tok-trigger' } })
    await disconnectPostgres()
  })

  afterEach(async () => {
    await getPrismaClient().trigger.deleteMany({ where: { licensee: licenseeId } })
  })

  const repo = new PrismaTriggerDatabaseRepository()

  const baseFields = {
    triggerKind: 'text',
    expression: 'hello',
    order: 1,
  }

  describe('#create', () => {
    it('persists a trigger and returns it with an id', async () => {
      const result = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      expect((result as any).id).toBeDefined()
      expect((result as any).expression).toEqual('hello')
    })
  })

  describe('#findFirst', () => {
    it('finds a trigger by expression and licensee', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      const found = await repo.findFirst({ expression: baseFields.expression, licensee: licenseeId })
      expect(found).not.toBeNull()
      expect((found as any).expression).toEqual('hello')
    })

    it('returns null when not found', async () => {
      const found = await repo.findFirst({ expression: 'nonexistent' })
      expect(found).toBeNull()
    })
  })

  describe('#find', () => {
    it('returns all matching triggers', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.create({ ...baseFields, expression: 'bye', licensee: licenseeId } as any)
      const results = await repo.find({ licensee: licenseeId })
      expect(results.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('#update', () => {
    it('updates a trigger by id', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.update((created as any)._id, { expression: 'updated' } as any)
      const found = await repo.findFirst({ licensee: licenseeId, triggerKind: 'text' })
      expect((found as any).expression).toEqual('updated')
    })
  })

  describe('#save', () => {
    it('upserts a trigger', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      ;(created as any).expression = 'upserted'
      await repo.save(created as any)
      const found = await repo.findFirst({ licensee: licenseeId, triggerKind: 'text' })
      expect((found as any).expression).toEqual('upserted')
    })
  })

  describe('#delete', () => {
    it('removes a trigger by expression and licensee', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.delete({ expression: baseFields.expression, licensee: licenseeId })
      const found = await repo.findFirst({ expression: baseFields.expression, licensee: licenseeId })
      expect(found).toBeNull()
    })
  })

  describe('#findManyTriggers', () => {
    const seedExpressions = async (expressions: string[]) => {
      for (const expression of expressions)
        await repo.create({ ...baseFields, expression, licensee: licenseeId } as any)
    }

    it('returns the licensee triggers oldest first', async () => {
      await seedExpressions(['alpha', 'beta', 'gamma'])
      const found = await repo.findManyTriggers({ licensee: String(licenseeId) })
      expect(found.map((t: any) => t.expression)).toEqual(['alpha', 'beta', 'gamma'])
    })

    it('paginates with a 1-based page', async () => {
      await seedExpressions(['alpha', 'beta', 'gamma'])
      const found = await repo.findManyTriggers({ licensee: String(licenseeId), page: 2, limit: 1 })
      expect(found.map((t: any) => t.expression)).toEqual(['beta'])
    })

    it('filters by expression ignoring case and by kind', async () => {
      await seedExpressions(['alpha', 'beta'])
      const byText = await repo.findManyTriggers({ licensee: String(licenseeId), expression: 'ALP' })
      expect(byText.map((t: any) => t.expression)).toEqual(['alpha'])
      const byKind = await repo.findManyTriggers({ licensee: String(licenseeId), kind: 'nonexistent' })
      expect(byKind).toEqual([])
    })
  })
})
