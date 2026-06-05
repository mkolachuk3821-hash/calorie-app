import { getStatsData } from '@/lib/actions/stats'
import { StatsClient } from './StatsClient'

export default async function StatsPage() {
  const data = await getStatsData(7)
  return (
    <div>
      <h1 className="text-xl font-bold mb-4">Статистика</h1>
      <StatsClient initialData={data} initialPeriod={7} />
    </div>
  )
}
