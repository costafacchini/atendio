import { RepositoryMemory, PrismaRepository } from './repository'
import { IRoom } from '../../types'
import { getPrismaClient, getDb } from '../../config/postgres'
import { tryGetActiveRepositories } from './activeState'
import { sql, emptySql, intList, queryRows, CODEC } from './rawSql'

function toIntId(id: string | number): number {
  return typeof id === 'string' ? parseInt(id, 10) : id
}

class RoomRepositoryMemory extends RepositoryMemory<IRoom> {
  async create(fields: any = {}) {
    const normalized = fields?.roomId != null ? { ...fields, roomId: String(fields.roomId) } : fields
    return await super.create({
      closed: false,
      ...(normalized ?? {}),
    })
  }

  async findOpenForContact(contactId: any): Promise<IRoom | null> {
    const records = await this.find({ contact: contactId, closed: false })
    return records[0] ?? null
  }
}

class PrismaRoomDatabaseRepository extends PrismaRepository<IRoom> {
  delegate() {
    return getPrismaClient().room
  }
  collection() {
    return getDb().orm.public.Room
  }

  protected fkFields() {
    return ['contact', 'agent', 'department', 'inbox']
  }

  async findById(id: string | number): Promise<IRoom | null> {
    const record = await this.collection().first({ id: toIntId(id) })
    return this.fromDB(record) as unknown as IRoom | null
  }

  async close(id: string | number): Promise<void> {
    await this.collection()
      .where({ id: toIntId(id) })
      .updateFirst({ status: 'closed', closed: true, closedAt: new Date() })
  }

  async findOpenForContact(contactId: string | number): Promise<IRoom | null> {
    return (await this.findFirst({ contact: toIntId(contactId), closed: false })) as IRoom | null
  }

  async avgDuration(contactIds: number[] | null, startDate: Date, endDate: Date): Promise<number> {
    const contactFilter = contactIds && contactIds.length > 0 ? sql`AND contact IN (${intList(contactIds)})` : emptySql

    const rows = await queryRows<{ avg: number | null }>(
      sql`
      SELECT COALESCE(AVG(EXTRACT(EPOCH FROM ("closedAt" - "createdAt")))::float, 0) AS avg
      FROM rooms
      WHERE "closedAt" >= ${startDate}
        AND "closedAt" < ${endDate}
        ${contactFilter}
    `,
      { avg: { codecId: CODEC.float8, nullable: true } },
    )
    return parseFloat(((rows[0]?.avg ?? 0) as number).toFixed(2))
  }

  // Newest first; fetches limit + 1 so the caller can detect whether a next page exists.
  async findManyPaged(params: Record<string, unknown>, page: number, limit: number): Promise<IRoom[]> {
    return (await this.newestFirstPage(params, page, limit)).map((record: any) => this.fromDB(record)) as IRoom[]
  }

  async findForLicensee(
    licenseeId: string | number,
    opts: { departmentIds?: number[]; page?: number; limit?: number; contactIds?: number[]; inboxId?: string } = {},
  ): Promise<any[]> {
    const { departmentIds = [], page = 1, limit = 20, contactIds = [], inboxId } = opts

    const where: Record<string, any> = { closed: false }
    const andConditions: any[] = []

    if (contactIds.length > 0) {
      where.contact = { in: contactIds }
    }

    if (departmentIds.length > 0) {
      andConditions.push({ OR: [{ department: null }, { department: { in: departmentIds } }] })
    }

    if (inboxId) {
      // Also include rooms without an inbox (legacy / pre-migration data)
      andConditions.push({ OR: [{ inbox: parseInt(String(inboxId), 10) }, { inbox: null }] })
    }

    if (andConditions.length > 0) {
      where.AND = andConditions
    }

    return await this.newestFirstPage(where, page, limit)
  }

  private async newestFirstPage(params: Record<string, unknown>, page: number, limit: number): Promise<any[]> {
    return await this.filtered(params)
      .orderBy((row: any) => row.createdAt.desc())
      .offset((page - 1) * limit)
      .limit(limit + 1)
      .all()
  }
}

// Factory for backward-compatibility with specs that call new RoomRepositoryDatabase().
// Returns the active shared instance when memory repos are installed.

function RoomRepositoryDatabase(this: any): any {
  const active = tryGetActiveRepositories()
  if (active) return active.roomRepository
  return new RoomRepositoryMemory()
}
RoomRepositoryDatabase.prototype = RoomRepositoryMemory.prototype

export { RoomRepositoryDatabase, RoomRepositoryMemory, PrismaRoomDatabaseRepository }
