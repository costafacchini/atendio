import postgres from '@prisma/orm-postgres/runtime'
import { contractFromJson } from '@prisma/orm-postgres/static'
import type { Contract } from '../../generated/prisma8/contract.d'
import contractJson from '../../generated/prisma8/contract.json'
import { logger } from '../app/helpers/logger'

const contract = contractFromJson<Contract>(contractJson)

let db: ReturnType<typeof createDb> | null = null

function createDb() {
  return postgres({ url: process.env['DATABASE_URL'] as string, contract })
}

function getDb(): ReturnType<typeof createDb> {
  if (!db) db = createDb()
  return db
}

async function connectPostgres(): Promise<void> {
  await getDb().connect()
  logger.info('PostgreSQL connected')
}

async function disconnectPostgres(): Promise<void> {
  if (db) {
    await db.close()
    db = null
  }
}

export { getDb, contract, connectPostgres, disconnectPostgres }
