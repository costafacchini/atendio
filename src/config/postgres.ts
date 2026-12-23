import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../generated/prisma/client'
import type { Contract } from '../../generated/prisma8/contract.d'
import contractJson from '../../generated/prisma8/contract.json'
import { logger } from '../app/helpers/logger'

const contract = contractFromJson<Contract>(contractJson)

let prisma: PrismaClient | null = null
let db: ReturnType<typeof createDb> | null = null

function createDb() {
  return postgres({ url: process.env['DATABASE_URL'] as string, contract })
}

function getPrismaClient(): PrismaClient {
  if (!prisma) {
    const adapter = new PrismaPg({ connectionString: process.env['DATABASE_URL'] })
    prisma = new PrismaClient({ adapter })
  }
  return prisma
}

// Prisma 8 client; coexists with getPrismaClient() until every repository is migrated.
function getDb(): ReturnType<typeof createDb> {
  if (!db) db = createDb()
  return db
}

async function connectPostgres(): Promise<void> {
  await getPrismaClient().$connect()
  await getDb().connect()
  logger.info('PostgreSQL connected')
}

async function disconnectPostgres(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect()
    prisma = null
  }
  if (db) {
    await db.close()
    db = null
  }
}

export { getPrismaClient, getDb, contract, connectPostgres, disconnectPostgres }
