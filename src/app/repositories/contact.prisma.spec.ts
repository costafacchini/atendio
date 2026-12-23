// Integration tests for PrismaContactDatabaseRepository.
// Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { PrismaContactDatabaseRepository } from './contact'
import { connectPostgres, disconnectPostgres, getPrismaClient } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('PrismaContactDatabaseRepository', () => {
  let licenseeId: number

  beforeAll(async () => {
    await connectPostgres()
    const licensee = await getPrismaClient().licensee.create({
      data: { name: 'Test Licensee', apiToken: 'tok-contact', licenseKind: 'demo', active: true },
    })
    licenseeId = licensee.id
  })

  afterAll(async () => {
    await getPrismaClient().licensee.deleteMany({ where: { apiToken: 'tok-contact' } })
    await disconnectPostgres()
  })

  afterEach(async () => {
    await getPrismaClient().contact.deleteMany({ where: { licensee: licenseeId } })
  })

  const repo = new PrismaContactDatabaseRepository()

  const baseFields = {
    number: '5511999990001',
    type: 'whatsapp',
    talkingWithChatBot: false,
    active: true,
    isGroup: false,
  }

  describe('#create', () => {
    it('persists a contact and returns it with an id', async () => {
      const result = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      expect((result as any).id).toBeDefined()
      expect((result as any).number).toEqual('5511999990001')
    })
  })

  describe('#findFirst', () => {
    it('finds a contact by number and licensee', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      const found = await repo.findFirst({ number: baseFields.number, licensee: licenseeId })
      expect(found).not.toBeNull()
      expect((found as any).number).toEqual('5511999990001')
    })

    it('returns null when not found', async () => {
      const found = await repo.findFirst({ number: '0000000000', licensee: licenseeId })
      expect(found).toBeNull()
    })
  })

  describe('#find', () => {
    it('returns all matching contacts', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.create({ ...baseFields, number: '5511999990002', licensee: licenseeId } as any)
      const results = await repo.find({ licensee: licenseeId })
      expect(results.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('#update', () => {
    it('updates a contact by id', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.update((created as any)._id, { talkingWithChatBot: true } as any)
      const found = await repo.findFirst({ number: baseFields.number, licensee: licenseeId })
      expect((found as any).talkingWithChatBot).toBe(true)
    })
  })

  describe('#save', () => {
    it('upserts a contact', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId } as any)
      ;(created as any).talkingWithChatBot = true
      await repo.save(created as any)
      const found = await repo.findFirst({ number: baseFields.number, licensee: licenseeId })
      expect((found as any).talkingWithChatBot).toBe(true)
    })
  })

  describe('#delete', () => {
    it('removes a contact by number and licensee', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId } as any)
      await repo.delete({ number: baseFields.number, licensee: licenseeId })
      const found = await repo.findFirst({ number: baseFields.number, licensee: licenseeId })
      expect(found).toBeNull()
    })
  })

  describe('#findIds', () => {
    it('returns integer IDs for matching contacts', async () => {
      await getPrismaClient().contact.create({
        data: { number: '11999990001', talkingWithChatBot: false, licensee: licenseeId },
      })
      const ids = await repo.findIds({ licensee: licenseeId })
      expect(Array.isArray(ids)).toBe(true)
      expect(ids.length).toBeGreaterThanOrEqual(1)
      ids.forEach((id) => expect(typeof id).toBe('number'))
    })

    it('returns empty array when no contacts match', async () => {
      const ids = await repo.findIds({ licensee: 999999 })
      expect(ids).toEqual([])
    })
  })

  describe('#findManyContacts', () => {
    const seed = (number: string, fields: Record<string, unknown> = {}) =>
      repo.create({ ...baseFields, number, type: 'whatsapp', licensee: licenseeId, ...fields } as any)

    it('returns active contacts oldest first and skips deactivated ones', async () => {
      await seed('5511900000001', { name: 'Ana' })
      await seed('5511900000002', { name: 'Bia', active: false })
      await seed('5511900000003', { name: 'Caio' })
      const found = await repo.findManyContacts({ licensee: String(licenseeId) })
      expect(found.map((c: any) => c.name)).toEqual(['Ana', 'Caio'])
    })

    it('matches any expression word across fields ignoring case, and paginates', async () => {
      await seed('5511900000001', { name: 'Ana Lima' })
      await seed('5511900000002', { name: 'Bia Souza', email: 'bia@test.com' })
      const found = await repo.findManyContacts({ licensee: String(licenseeId), expression: 'LIMA bia@' })
      expect(found.map((c: any) => c.name)).toEqual(['Ana Lima', 'Bia Souza'])
      const page = await repo.findManyContacts({ licensee: String(licenseeId), page: 2, limit: 1 })
      expect(page.map((c: any) => c.name)).toEqual(['Bia Souza'])
    })

    it('filters by wa_start_chat range and group flag', async () => {
      await seed('5511900000001', { name: 'Old', wa_start_chat: new Date('2020-01-01T00:00:00Z') })
      await seed('5511900000002', { name: 'Recent', wa_start_chat: new Date('2024-06-01T00:00:00Z'), isGroup: true })
      const ranged = await repo.findManyContacts({
        licensee: String(licenseeId),
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2025-01-01T00:00:00Z',
      })
      expect(ranged.map((c: any) => c.name)).toEqual(['Recent'])
      const groups = await repo.findManyContacts({ licensee: String(licenseeId), isGroup: true })
      expect(groups.map((c: any) => c.name)).toEqual(['Recent'])
    })
  })

  describe('#findByIds', () => {
    it('returns the requested contacts and ignores invalid ids', async () => {
      const a = await repo.create({ ...baseFields, number: '5511900000001', licensee: licenseeId } as any)
      await repo.create({ ...baseFields, number: '5511900000002', licensee: licenseeId } as any)
      const found = await repo.findByIds([(a as any).id, 'not-a-number'])
      expect(found.map((c: any) => c.number)).toEqual(['5511900000001'])
      expect(await repo.findByIds([])).toEqual([])
    })
  })

  describe('#deactivateGroupsForLicensee', () => {
    it('deactivates only the group contacts of the licensee', async () => {
      await repo.create({ ...baseFields, number: '5511900000001', isGroup: true, licensee: licenseeId } as any)
      await repo.create({ ...baseFields, number: '5511900000002', isGroup: false, licensee: licenseeId } as any)
      await repo.deactivateGroupsForLicensee(String(licenseeId))
      const group = await repo.findFirst({ number: '5511900000001', licensee: licenseeId })
      const single = await repo.findFirst({ number: '5511900000002', licensee: licenseeId })
      expect((group as any).active).toBe(false)
      expect((single as any).active).toBe(true)
    })
  })
})
