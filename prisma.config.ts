import 'dotenv/config'
import { definePrismaConfig } from 'prisma/config'
import {
  defineConfig as definePostgresConfig,
  postgres16,
  postgresDriver,
  prisma7Schema,
} from '@prisma/orm-postgres/config'

// postgres16 = oldest PostgreSQL version this project runs (docker-compose); raise it if the minimum changes.
export default definePrismaConfig({
  orm: definePostgresConfig({
    contract: prisma7Schema('prisma/schema.prisma', {
      requiredCapabilities: [...postgres16, ...postgresDriver],
    }),
    output: 'generated/prisma8',
    db: { connection: process.env['DATABASE_URL'] },
  }),
})
