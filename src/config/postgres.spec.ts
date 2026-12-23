const mockPrismaConnect = jest.fn()
const mockPrismaDisconnect = jest.fn()
const mockDbConnect = jest.fn()
const mockDbClose = jest.fn()
const mockPostgresFactory = jest.fn()

class MockFakePrismaClient {
  $connect = mockPrismaConnect
  $disconnect = mockPrismaDisconnect
}

class MockFakePostgresClient {
  connect = mockDbConnect
  close = mockDbClose
}

jest.mock('../../generated/prisma/client', () => ({ PrismaClient: jest.fn(() => new MockFakePrismaClient()) }))
jest.mock('@prisma/adapter-pg', () => ({ PrismaPg: class {} }))
jest.mock('@prisma/orm-postgres/static', () => ({ contractFromJson: (json: unknown) => json }))
jest.mock('@prisma/orm-postgres/runtime', () => ({
  __esModule: true,
  default: (options: unknown) => {
    mockPostgresFactory(options)
    return new MockFakePostgresClient()
  },
}))
jest.mock('../app/helpers/logger', () => ({ logger: { info: jest.fn() } }))

import { getDb, connectPostgres, disconnectPostgres } from './postgres'

describe('postgres config', () => {
  beforeEach(async () => {
    await disconnectPostgres()
    jest.clearAllMocks()
  })

  describe('getDb', () => {
    it('returns the same Prisma 8 client on repeated calls', () => {
      expect(getDb()).toBe(getDb())
      expect(mockPostgresFactory).toHaveBeenCalledTimes(1)
    })

    it('builds the client from DATABASE_URL and the emitted contract', () => {
      process.env['DATABASE_URL'] = 'postgresql://user:pass@localhost:5432/atendio_test'

      getDb()

      expect(mockPostgresFactory).toHaveBeenCalledWith(
        expect.objectContaining({ url: 'postgresql://user:pass@localhost:5432/atendio_test' }),
      )
    })
  })

  describe('connectPostgres', () => {
    it('connects both the Prisma 7 and Prisma 8 clients', async () => {
      await connectPostgres()

      expect(mockPrismaConnect).toHaveBeenCalledTimes(1)
      expect(mockDbConnect).toHaveBeenCalledTimes(1)
    })
  })

  describe('disconnectPostgres', () => {
    it('closes both clients and allows a fresh Prisma 8 client afterwards', async () => {
      const first = getDb()
      await connectPostgres()

      await disconnectPostgres()

      expect(mockPrismaDisconnect).toHaveBeenCalledTimes(1)
      expect(mockDbClose).toHaveBeenCalledTimes(1)
      expect(getDb()).not.toBe(first)
    })

    it('does nothing when no client was created', async () => {
      await disconnectPostgres()

      expect(mockPrismaDisconnect).not.toHaveBeenCalled()
      expect(mockDbClose).not.toHaveBeenCalled()
    })
  })
})
