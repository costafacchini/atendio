import { v4 as uuidv4 } from 'uuid'
import { RepositoryMemory, PrismaRepository } from './repository'
import { IDepartment } from '../../types'
import { getPrismaClient, getDb } from '../../config/postgres'
import { tryGetActiveRepositories } from './activeState'

const BOOLEAN_CODEC = 'pg/bool@1'

// jsonb containment (@>): true when the JSON array in `usersColumn` holds `userId`.
function usersContain(fns: any, usersColumn: unknown, userId: string) {
  return fns.raw`${usersColumn} @> ${JSON.stringify([userId])}::jsonb`.returns(BOOLEAN_CODEC)
}

class DepartmentRepositoryMemory extends RepositoryMemory<IDepartment> {}

class PrismaDepartmentDatabaseRepository extends PrismaRepository<IDepartment> {
  delegate() {
    return getPrismaClient().department
  }
  collection() {
    return getDb().orm.public.Department
  }
  protected fkFields() {
    return ['licensee', 'inbox']
  }

  async create(fields: Partial<IDepartment> = {}): Promise<IDepartment> {
    const withToken = (fields as any).departmentToken ? fields : { ...fields, departmentToken: uuidv4() }
    return await super.create(withToken)
  }

  /**
   * Returns IDs of departments whose `users` JSON array contains the given userId.
   * Replaces the Mongoose: departmentRepository.model().find({ users, licensee, active }).select('_id').lean()
   * `users` is a JSONB column storing string user IDs, e.g. ["abc123", "def456"].
   */
  async findIds(
    params: {
      users?: string | number
      licensee?: string | number
      active?: boolean
    } = {},
  ): Promise<number[]> {
    const { users: userId, licensee: licenseeId, active } = params
    const where = {
      ...(licenseeId != null ? { licensee: parseInt(String(licenseeId), 10) } : {}),
      ...(active != null ? { active } : {}),
    }
    const matching = this.filtered(where).select('id')
    const records =
      userId != null
        ? await matching
            .where((row: any, { fns }: any) => fns.eq(usersContain(fns, row.users, String(userId)), true))
            .all()
        : await matching.all()
    return records.map((record: { id: number }) => record.id)
  }
}

// Factory for backward-compatibility with specs that call new DepartmentRepositoryDatabase().
// Returns the active shared instance when memory repos are installed.

function DepartmentRepositoryDatabase(this: any): any {
  const active = tryGetActiveRepositories()
  if (active) return active.departmentRepository
  return new DepartmentRepositoryMemory()
}
DepartmentRepositoryDatabase.prototype = DepartmentRepositoryMemory.prototype

export { DepartmentRepositoryDatabase, DepartmentRepositoryMemory, PrismaDepartmentDatabaseRepository }
