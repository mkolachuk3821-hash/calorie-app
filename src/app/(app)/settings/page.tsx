import { getProfile } from '@/lib/actions/profile'
import { SettingsClient } from './SettingsClient'
import { PageTitle } from '@/components/layout/PageTitle'

export default async function SettingsPage() {
  const profile = await getProfile()
  return (
    <div>
      <PageTitle page="settings" />
      <SettingsClient profile={profile} />
    </div>
  )
}
