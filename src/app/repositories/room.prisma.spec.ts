// Integration tests for PrismaRoomDatabaseRepository.
// Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { PrismaRoomDatabaseRepository } from './room'
import { connectPostgres, disconnectPostgres, getPrismaClient } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('PrismaRoomDatabaseRepository', () => {
  let licenseeId: number
  let contactId: number

  beforeAll(async () => {
    await connectPostgres()
    const licensee = await getPrismaClient().licensee.create({
      data: { name: 'Test Licensee', apiToken: 'tok-room', licenseKind: 'demo', active: true },
    })
    licenseeId = licensee.id
    const contact = await getPrismaClient().contact.create({
      data: { number: '5511999990099', talkingWithChatBot: false, licensee: licenseeId, active: true, isGroup: false },
    })
    contactId = contact.id
  })

  afterAll(async () => {
    await getPrismaClient().contact.deleteMany({ where: { licensee: licenseeId } })
    await getPrismaClient().licensee.deleteMany({ where: { apiToken: 'tok-room' } })
    await disconnectPostgres()
  })

  afterEach(async () => {
    await getPrismaClient().room.deleteMany({ where: { contact: contactId } })
  })

  const repo = new PrismaRoomDatabaseRepository()

  describe('#create', () => {
    it('persists a room and returns it with an id', async () => {
      const result = await repo.create({ contact: contactId, closed: false } as any)
      expect((result as any).id).toBeDefined()
      expect((result as any).closed).toBe(false)
    })
  })

  describe('#findFirst', () => {
    it('finds a room by contact', async () => {
      await repo.create({ contact: contactId, closed: false } as any)
      const found = await repo.findFirst({ contact: contactId })
      expect(found).not.toBeNull()
      expect((found as any).contact).toEqual(contactId)
    })

    it('returns null when not found', async () => {
      const found = await repo.findFirst({ contact: 999999 })
      expect(found).toBeNull()
    })
  })

  describe('#find', () => {
    it('returns all matching rooms', async () => {
      await repo.create({ contact: contactId, closed: false } as any)
      await repo.create({ contact: contactId, closed: true } as any)
      const results = await repo.find({ contact: contactId })
      expect(results.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('#update', () => {
    it('updates a room by id', async () => {
      const created = await repo.create({ contact: contactId, closed: false } as any)
      await repo.update((created as any)._id, { closed: true } as any)
      const found = await repo.findFirst({ contact: contactId })
      expect((found as any).closed).toBe(true)
    })
  })

  describe('#save', () => {
    it('upserts a room', async () => {
      const created = await repo.create({ contact: contactId, closed: false } as any)
      ;(created as any).closed = true
      await repo.save(created as any)
      const found = await repo.findFirst({ contact: contactId })
      expect((found as any).closed).toBe(true)
    })
  })

  describe('#delete', () => {
    it('removes a room by contact', async () => {
      await repo.create({ contact: contactId, closed: false } as any)
      await repo.delete({ contact: contactId })
      const found = await repo.findFirst({ contact: contactId })
      expect(found).toBeNull()
    })
  })

  describe('#findById', () => {
    it('returns a room by integer id', async () => {
      const created = await getPrismaClient().room.create({
        data: { contact: contactId, status: 'pending' },
      })
      const found = await repo.findById(created.id)
      expect(found).not.toBeNull()
      expect((found as any)._id).toBeDefined()
    })

    it('returns null for non-existent id', async () => {
      const found = await repo.findById(999999)
      expect(found).toBeNull()
    })
  })

  describe('#close', () => {
    it('sets closed, status, and closedAt', async () => {
      const created = await getPrismaClient().room.create({
        data: { contact: contactId, status: 'pending' },
      })
      await repo.close(created.id)
      const updated = await getPrismaClient().room.findUnique({ where: { id: created.id } })
      expect(updated?.closed).toBe(true)
      expect(updated?.status).toBe('closed')
      expect(updated?.closedAt).not.toBeNull()
    })
  })

  describe('#findOpenForContact', () => {
    it('returns open room for contact', async () => {
      await getPrismaClient().room.create({ data: { contact: contactId, closed: false } })
      const found = await repo.findOpenForContact(contactId)
      expect(found).not.toBeNull()
    })

    it('returns null when no open room exists for contact', async () => {
      const found = await repo.findOpenForContact(999999)
      expect(found).toBeNull()
    })
  })

  describe('#avgDuration', () => {
    it('returns a number', async () => {
      const n = await repo.avgDuration(null, new Date('2020-01-01'), new Date())
      expect(typeof n).toBe('number')
    })
  })

  describe('#findManyPaged', () => {
    it('returns rooms matching filter', async () => {
      await getPrismaClient().room.create({ data: { contact: contactId, closed: false } })
      const rooms = await repo.findManyPaged({ closed: false }, 1, 10)
      expect(Array.isArray(rooms)).toBe(true)
      expect(rooms.length).toBeGreaterThanOrEqual(1)
    })
  })

  describe('#findForLicensee', () => {
    it('returns open rooms for the given contactIds', async () => {
      await getPrismaClient().room.create({ data: { contact: contactId, closed: false } })
      const rooms = await repo.findForLicensee(licenseeId, { contactIds: [contactId] })
      expect(Array.isArray(rooms)).toBe(true)
      expect(rooms.length).toBeGreaterThanOrEqual(1)
      expect(rooms.every((r: any) => r.closed === false)).toBe(true)
    })

    it('returns empty array when contactIds list is empty', async () => {
      await getPrismaClient().room.create({ data: { contact: contactId, closed: false } })
      const rooms = await repo.findForLicensee(licenseeId, { contactIds: [999999] })
      expect(rooms.length).toBe(0)
    })
  })

  describe('with dated fixtures', () => {
    const seed = (fields: Record<string, unknown>) =>
      repo.create({ contact: contactId, closed: false, ...fields } as any)

    it('#avgDuration averages closedAt - createdAt in seconds and honours the contact filter', async () => {
      await seed({ createdAt: new Date('2024-05-01T10:00:00Z'), closedAt: new Date('2024-05-01T10:01:00Z') })
      await seed({ createdAt: new Date('2024-05-01T11:00:00Z'), closedAt: new Date('2024-05-01T11:03:00Z') })
      const window = [new Date('2024-05-01T00:00:00Z'), new Date('2024-05-02T00:00:00Z')] as const
      expect(await repo.avgDuration([contactId], ...window)).toBe(120)
      expect(await repo.avgDuration(null, ...window)).toBeGreaterThanOrEqual(0)
      expect(await repo.avgDuration([contactId + 1000000], ...window)).toBe(0)
    })

    it('#findManyPaged returns newest first and fetches one extra row', async () => {
      await seed({ roomId: 'old', createdAt: new Date('2024-05-01T10:00:00Z') })
      await seed({ roomId: 'mid', createdAt: new Date('2024-05-01T11:00:00Z') })
      await seed({ roomId: 'new', createdAt: new Date('2024-05-01T12:00:00Z') })
      const first = await repo.findManyPaged({ contact: contactId }, 1, 2)
      expect(first.map((r: any) => r.roomId)).toEqual(['new', 'mid', 'old'])
      const second = await repo.findManyPaged({ contact: contactId }, 2, 2)
      expect(second.map((r: any) => r.roomId)).toEqual(['old'])
    })

    it('#findForLicensee keeps unassigned department/inbox rooms and narrows by ids', async () => {
      await seed({ roomId: 'no-dept', department: null, inbox: null, createdAt: new Date('2024-05-01T10:00:00Z') })
      await seed({ roomId: 'dept-7', department: 7, inbox: 3, createdAt: new Date('2024-05-01T11:00:00Z') })
      await seed({ roomId: 'dept-8', department: 8, inbox: 4, createdAt: new Date('2024-05-01T12:00:00Z') })
      await seed({ roomId: 'closed', closed: true, department: 7, inbox: 3 })

      const byDept = await repo.findForLicensee(licenseeId, { contactIds: [contactId], departmentIds: [7] })
      expect(byDept.map((r: any) => r.roomId)).toEqual(['dept-7', 'no-dept'])
      const byInbox = await repo.findForLicensee(licenseeId, { contactIds: [contactId], inboxId: '4' })
      expect(byInbox.map((r: any) => r.roomId)).toEqual(['dept-8', 'no-dept'])
    })

    it('#findOpenForContact ignores closed rooms and #close stamps closedAt', async () => {
      const open = await seed({ roomId: 'open' })
      await seed({ roomId: 'shut', closed: true })
      expect(((await repo.findOpenForContact(contactId)) as any).roomId).toBe('open')
      await repo.close((open as any).id)
      expect(await repo.findOpenForContact(contactId)).toBeNull()
    })
  })
})
