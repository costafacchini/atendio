import { all } from '@prisma/orm-postgres/orm-client'
import { getDb } from '../../config/postgres'
import { buildPredicate } from './prismaWhere'

type Row = Record<string, unknown>
type WhereInput = Record<string, unknown>

// Setup/teardown for *.prisma.spec.ts. Keeps the Prisma-7 `{ data }` / `{ where }` call shape so
// the specs read the same, but talks to the v8 client and does not depend on the repository under test.
class SpecTable {
  constructor(private readonly model: string) {}

  private collection(): any {
    return (getDb().orm.public as Record<string, any>)[this.model]
  }

  create({ data }: { data: Row }): Promise<Row & { id: number }> {
    return this.collection().create(data)
  }

  findUnique({ where }: { where: WhereInput }): Promise<(Row & { id: number }) | null> {
    return this.collection()
      .where(buildPredicate(where, []) ?? all())
      .first()
  }

  async deleteMany({ where }: { where: WhereInput }): Promise<void> {
    await this.collection()
      .where(buildPredicate(where, []) ?? all())
      .deleteAll()
  }
}

const specDb = {
  body: new SpecTable('Body'),
  contact: new SpecTable('Contact'),
  department: new SpecTable('Department'),
  inbox: new SpecTable('Inbox'),
  licensee: new SpecTable('Licensee'),
  message: new SpecTable('Message'),
  room: new SpecTable('Room'),
  template: new SpecTable('Template'),
  trigger: new SpecTable('Trigger'),
  user: new SpecTable('User'),
  whatsappSession: new SpecTable('WhatsappSession'),
}

export { specDb }
