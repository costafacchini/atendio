// Integration tests for PrismaMessageDatabaseRepository.
// Requires RUN_POSTGRES_TESTS=1 and a reachable DATABASE_URL.
import { PrismaMessageDatabaseRepository } from './message'
import { connectPostgres, disconnectPostgres, getPrismaClient } from '../../config/postgres'

const describeIf = process.env['RUN_POSTGRES_TESTS'] === '1' ? describe : describe.skip

describeIf('PrismaMessageDatabaseRepository', () => {
  let licenseeId: number
  let contactId: number

  beforeAll(async () => {
    await connectPostgres()
    const licensee = await getPrismaClient().licensee.create({
      data: { name: 'Test Licensee', apiToken: 'tok-message', licenseKind: 'demo', active: true },
    })
    licenseeId = licensee.id
    const contact = await getPrismaClient().contact.create({
      data: { number: '5511999990088', talkingWithChatBot: false, licensee: licenseeId, active: true, isGroup: false },
    })
    contactId = contact.id
  })

  afterAll(async () => {
    await getPrismaClient().contact.deleteMany({ where: { licensee: licenseeId } })
    await getPrismaClient().licensee.deleteMany({ where: { apiToken: 'tok-message' } })
    await disconnectPostgres()
  })

  afterEach(async () => {
    await getPrismaClient().message.deleteMany({ where: { contact: contactId } })
  })

  const repo = new PrismaMessageDatabaseRepository()

  const baseFields = {
    number: 'msg-001',
    destination: 'to-chat',
    fromMe: false,
    kind: 'text',
    sended: false,
  }

  describe('#create', () => {
    it('persists a message and returns it with an id', async () => {
      const result = await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      expect((result as any).id).toBeDefined()
      expect((result as any).number).toEqual('msg-001')
    })

    it('strips cart field from the created record', async () => {
      const result = await repo.create({
        ...baseFields,
        cart: 'some-cart-data',
        licensee: licenseeId,
        contact: contactId,
      } as any)
      expect((result as any).cart).toBeUndefined()
    })
  })

  describe('#findFirst', () => {
    it('finds a message by number', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      const found = await repo.findFirst({ number: baseFields.number })
      expect(found).not.toBeNull()
      expect((found as any).number).toEqual('msg-001')
    })

    it('returns null when not found', async () => {
      const found = await repo.findFirst({ number: 'nonexistent-msg' })
      expect(found).toBeNull()
    })
  })

  describe('#find', () => {
    it('returns all matching messages', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      await repo.create({ ...baseFields, number: 'msg-002', licensee: licenseeId, contact: contactId } as any)
      const results = await repo.find({ licensee: licenseeId })
      expect(results.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('#update', () => {
    it('updates a message by id', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      await repo.update((created as any)._id, { sended: true } as any)
      const found = await repo.findFirst({ number: baseFields.number })
      expect((found as any).sended).toBe(true)
    })
  })

  describe('#save', () => {
    it('upserts a message', async () => {
      const created = await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      ;(created as any).sended = true
      await repo.save(created as any)
      const found = await repo.findFirst({ number: baseFields.number })
      expect((found as any).sended).toBe(true)
    })
  })

  describe('#delete', () => {
    it('removes a message by number', async () => {
      await repo.create({ ...baseFields, licensee: licenseeId, contact: contactId } as any)
      await repo.delete({ number: baseFields.number })
      const found = await repo.findFirst({ number: baseFields.number })
      expect(found).toBeNull()
    })
  })

  describe('#message analytics', () => {
    describe('#countMessages', () => {
      it('returns a number', async () => {
        const n = await repo.countMessages({})
        expect(typeof n).toBe('number')
      })
    })

    describe('#groupByDay', () => {
      it('returns array of { _id, count }', async () => {
        const result = await repo.groupByDay(null, new Date('2020-01-01'), new Date())
        expect(Array.isArray(result)).toBe(true)
      })
    })

    describe('#groupByHour', () => {
      it('returns array of { _id, count }', async () => {
        const result = await repo.groupByHour(null, new Date('2020-01-01'), new Date())
        expect(Array.isArray(result)).toBe(true)
      })
    })

    describe('#avgQueueTime', () => {
      it('returns a number', async () => {
        const n = await repo.avgQueueTime(null, new Date('2020-01-01'), new Date())
        expect(typeof n).toBe('number')
      })
    })

    describe('#avgMessagesPerRoom', () => {
      it('returns a number', async () => {
        const n = await repo.avgMessagesPerRoom(null, new Date('2020-01-01'), new Date())
        expect(typeof n).toBe('number')
      })
    })

    describe('#lastMessagePerRoom', () => {
      it('returns empty array for empty roomIds', async () => {
        const result = await repo.lastMessagePerRoom([])
        expect(result).toEqual([])
      })
    })

    describe('#countForRoom', () => {
      it('returns a number', async () => {
        const n = await repo.countForRoom(999999)
        expect(typeof n).toBe('number')
        expect(n).toBe(0)
      })
    })

    describe('#findPagedForRoom', () => {
      it('returns an array', async () => {
        const msgs = await repo.findPagedForRoom(999999, 1, 30)
        expect(Array.isArray(msgs)).toBe(true)
      })
    })
  })

  describe('with dated fixtures', () => {
    const ROOM_A = 987001
    const ROOM_B = 987002
    const WINDOW_START = new Date('2024-05-01T00:00:00Z')
    const WINDOW_END = new Date('2024-05-03T00:00:00Z')

    const seed = (number: string, fields: Record<string, unknown> = {}) =>
      repo.create({
        ...baseFields,
        number,
        licensee: licenseeId,
        contact: contactId,
        createdAt: new Date('2024-05-01T10:30:00Z'),
        // text must be set: the system close filter (NOT (kind = 'text' AND text = ...)) drops NULL text rows, on Prisma 7 too
        text: 'hello',
        ...fields,
      } as any)

    describe('#groupByDay and #groupByHour', () => {
      it('count per UTC day and hour inside the window and skip the system close message', async () => {
        await seed('d1', { createdAt: new Date('2024-05-01T10:30:00Z') })
        await seed('d2', { createdAt: new Date('2024-05-01T10:45:00Z') })
        await seed('d3', { createdAt: new Date('2024-05-02T23:10:00Z') })
        await seed('d4', { createdAt: new Date('2024-05-02T11:00:00Z'), text: 'Chat encerrado pelo agente' })
        await seed('d5', { createdAt: new Date('2024-06-01T00:00:00Z') })

        const byDay = await repo.groupByDay(licenseeId, WINDOW_START, WINDOW_END)
        expect(byDay).toEqual([
          { _id: '2024-05-01', count: 2 },
          { _id: '2024-05-02', count: 1 },
        ])
        const byHour = await repo.groupByHour(licenseeId, WINDOW_START, WINDOW_END)
        expect(byHour).toEqual([
          { _id: '2024-05-01T10', count: 2 },
          { _id: '2024-05-02T23', count: 1 },
        ])
      })

      it('ignores messages of other licensees when a licensee is given', async () => {
        await seed('d1')
        expect(await repo.groupByDay(licenseeId + 1000000, WINDOW_START, WINDOW_END)).toEqual([])
      })
    })

    describe('#avgQueueTime', () => {
      it('averages seconds between createdAt and sendedAt rounded to 2 decimals', async () => {
        await seed('q1', { sendedAt: new Date('2024-05-01T10:30:10Z') })
        await seed('q2', { sendedAt: new Date('2024-05-01T10:30:25Z') })
        await seed('q3')
        expect(await repo.avgQueueTime(licenseeId, WINDOW_START, WINDOW_END)).toBe(17.5)
      })

      it('returns 0 when nothing matches', async () => {
        expect(await repo.avgQueueTime(licenseeId, WINDOW_START, WINDOW_END)).toBe(0)
      })
    })

    describe('#avgMessagesPerRoom', () => {
      it('averages message counts across rooms', async () => {
        await seed('r1', { room: ROOM_A })
        await seed('r2', { room: ROOM_A })
        await seed('r3', { room: ROOM_A })
        await seed('r4', { room: ROOM_B })
        expect(await repo.avgMessagesPerRoom(licenseeId, WINDOW_START, WINDOW_END)).toBe(2)
      })
    })

    describe('#lastMessagePerRoom', () => {
      it('returns the newest non-system message of each room', async () => {
        await seed('l1', { room: ROOM_A, text: 'first', createdAt: new Date('2024-05-01T10:00:00Z') })
        await seed('l2', { room: ROOM_A, text: 'latest', createdAt: new Date('2024-05-01T11:00:00Z') })
        await seed('l3', {
          room: ROOM_A,
          text: 'Chat encerrado pelo agente',
          createdAt: new Date('2024-05-01T12:00:00Z'),
        })
        await seed('l4', { room: ROOM_B, text: 'only', createdAt: new Date('2024-05-01T09:00:00Z') })

        const rows = await repo.lastMessagePerRoom([ROOM_A, ROOM_B])
        expect(rows.map((row) => ({ room: row.room, text: row.text }))).toEqual([
          { room: ROOM_A, text: 'latest' },
          { room: ROOM_B, text: 'only' },
        ])
        expect(rows[0]!.createdAt).toEqual(new Date('2024-05-01T11:00:00Z'))
      })
    })

    describe('#groupByLicenseeAndDay', () => {
      it('groups daily counts per licensee', async () => {
        await seed('g1', { createdAt: new Date('2024-05-01T10:00:00Z') })
        await seed('g2', { createdAt: new Date('2024-05-01T11:00:00Z') })
        await seed('g3', { createdAt: new Date('2024-05-02T11:00:00Z') })
        const result = await repo.groupByLicenseeAndDay(WINDOW_START, WINDOW_END, String(licenseeId))
        expect(result).toEqual([
          {
            _id: String(licenseeId),
            days: [
              { date: '2024-05-01', count: 2 },
              { date: '2024-05-02', count: 1 },
            ],
          },
        ])
      })
    })

    describe('#countForRoom and #findPagedForRoom', () => {
      it('counts and pages a room oldest first fetching one extra row', async () => {
        await seed('p1', { room: ROOM_A, createdAt: new Date('2024-05-01T10:00:00Z') })
        await seed('p2', { room: ROOM_A, createdAt: new Date('2024-05-01T11:00:00Z') })
        await seed('p3', { room: ROOM_A, createdAt: new Date('2024-05-01T12:00:00Z') })
        expect(await repo.countForRoom(ROOM_A)).toBe(3)
        const page = await repo.findPagedForRoom(ROOM_A, 1, 2)
        expect(page.map((m: any) => m.number)).toEqual(['p1', 'p2', 'p3'])
        const second = await repo.findPagedForRoom(ROOM_A, 2, 2)
        expect(second.map((m: any) => m.number)).toEqual(['p3'])
      })
    })

    describe('#findFailed and #findSended', () => {
      it('splits failed and sended messages in the window, excluding the system close message', async () => {
        await seed('f1', { sended: false })
        await seed('f2', { sended: false, text: 'Chat encerrado pelo agente' })
        await seed('s1', { sended: true })
        const failed = await repo.findFailed(WINDOW_START, WINDOW_END, String(licenseeId))
        expect(failed.map((m: any) => m.number)).toEqual(['f1'])
        const sended = await repo.findSended(WINDOW_START, WINDOW_END, String(licenseeId))
        expect(sended.map((m: any) => m.number)).toEqual(['s1'])
      })
    })

    describe('#findManyMessages and #countManyMessages', () => {
      it('filters, sorts and paginates', async () => {
        await seed('m1', { createdAt: new Date('2024-05-01T10:00:00Z'), kind: 'text' })
        await seed('m2', { createdAt: new Date('2024-05-01T11:00:00Z'), kind: 'text' })
        await seed('m3', { createdAt: new Date('2024-05-01T12:00:00Z'), kind: 'image' })
        const base = { licensee: String(licenseeId), createdAtStart: WINDOW_START, createdAtEnd: WINDOW_END }

        const newestFirst = await repo.findManyMessages(base)
        expect(newestFirst.map((m: any) => m.number)).toEqual(['m3', 'm2', 'm1'])
        const textAsc = await repo.findManyMessages({ ...base, kind: 'text', sortOrder: 'asc' })
        expect(textAsc.map((m: any) => m.number)).toEqual(['m1', 'm2'])
        const page = await repo.findManyMessages({ ...base, page: 2, limit: 2 })
        expect(page.map((m: any) => m.number)).toEqual(['m1'])
        expect(await repo.countManyMessages({ ...base, kind: 'text' })).toBe(2)
      })

      it('excludes ignored and system close messages when sended is true', async () => {
        await seed('n1', { sended: true })
        await seed('n2', { sended: true, ignored: true })
        await seed('n3', { sended: true, text: 'Chat encerrado pelo agente' })
        const found = await repo.findManyMessages({ licensee: String(licenseeId), sended: true })
        expect(found.map((m: any) => m.number)).toEqual(['n1'])
      })
    })

    describe('#findScheduledPending', () => {
      it('returns unsent, not ignored messages scheduled after now', async () => {
        const now = new Date('2024-05-01T00:00:00Z')
        await seed('c1', { scheduledAt: new Date('2024-05-02T00:00:00Z'), sended: false, ignored: false })
        await seed('c2', { scheduledAt: new Date('2024-04-30T00:00:00Z'), sended: false, ignored: false })
        await seed('c3', { scheduledAt: new Date('2024-05-02T00:00:00Z'), sended: true, ignored: false })
        const found = await repo.findScheduledPending(now)
        expect(found.map((m: any) => m.number)).toEqual(['c1'])
      })
    })
  })
})
