import { getStatsData } from '@/lib/actions/stats'
import { StatsClient } from './StatsClient'
import { PageTitle } from '@/components/layout/PageTitle'

export default async function StatsPage() {
  const data = await getStatsData(7)
  return (
    <div>
      <PageTitle page="stats" />
      <StatsClient initialData={data} initialPeriod={7} />
    </div>
  )
}
