const mockDbConnect = jest.fn()
const mockDbClose = jest.fn()
const mockPostgresFactory = jest.fn()

class MockFakePostgresClient {
  connect = mockDbConnect
  close = mockDbClose
}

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
    it('returns the same client on repeated calls', () => {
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
    it('connects the client', async () => {
      await connectPostgres()

      expect(mockDbConnect).toHaveBeenCalledTimes(1)
    })
  })

  describe('disconnectPostgres', () => {
    it('closes the client and allows a fresh one afterwards', async () => {
      const first = getDb()
      await connectPostgres()

      await disconnectPostgres()

      expect(mockDbClose).toHaveBeenCalledTimes(1)
      expect(getDb()).not.toBe(first)
    })

    it('does nothing when no client was created', async () => {
      await disconnectPostgres()

      expect(mockDbClose).not.toHaveBeenCalled()
    })
  })
})
