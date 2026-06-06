import { createClient } from '@/lib/supabase/server'
import { getFoodEntries, getDatesWithEntries } from '@/lib/actions/entries'
import { getProfile } from '@/lib/actions/profile'
import { DiaryClient } from './DiaryClient'
import { PageTitle } from '@/components/layout/PageTitle'

export default async function DiaryPage() {
  const supabase = await createClient()
  await supabase.auth.getUser()

  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  const [entries, profile, markedDates] = await Promise.all([
    getFoodEntries(todayStr),
    getProfile(),
    getDatesWithEntries(today.getFullYear(), today.getMonth() + 1),
  ])

  return (
    <div>
      <PageTitle page="diary" />
      <DiaryClient
        initialEntries={entries as any}
        initialDate={todayStr}
        profile={profile}
        initialMarkedDates={markedDates}
      />
    </div>
  )
}
