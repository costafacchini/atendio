import 'dotenv/config'
import { definePrismaConfig } from 'prisma/config'
import {
  defineConfig as definePostgresConfig,
  postgres15,
  postgresDriver,
  prisma7Schema,
} from '@prisma/orm-postgres/config'

// postgres15 = PostgreSQL version of the local docker database (postgis/postgis:15); raise it if the minimum changes.
export default definePrismaConfig({
  orm: definePostgresConfig({
    contract: prisma7Schema('prisma/schema.prisma', {
      requiredCapabilities: [...postgres15, ...postgresDriver],
    }),
    output: 'generated/prisma8',
    db: { connection: process.env['DATABASE_URL'] },
  }),
})
