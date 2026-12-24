import 'dotenv/config'
import 'module-alias/register'
import moment from 'moment'

import { getDb } from './src/config/postgres'
import { buildPredicate } from './src/app/repositories/prismaWhere'

async function schedule() {
  // Destroys bodies older than 3 days that are concluded, to avoid unbounded DB growth.
  // Scheduled to run every day at 3am.

  try {
    const threeDaysAgo = moment().subtract(3, 'days')
    const end = moment(threeDaysAgo).endOf('day')

    const concludedOlderThanThreeDays = buildPredicate({
      createdAt: { lt: end.toDate() },
      kind: 'normal',
      concluded: true,
    })!
    const destroyed = await getDb().orm.public.Body.where(concludedOlderThanThreeDays).deleteAndCount()
    console.log(`Bodies concluded destroyed: ${destroyed}`)
  } catch (err) {
    console.log(err)
  }
  process.exit()
}

schedule()
