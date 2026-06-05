import { getProfile } from '@/lib/actions/profile'
import { SettingsClient } from './SettingsClient'

export default async function SettingsPage() {
  const profile = await getProfile()
  return (
    <div>
      <h1 className="text-xl font-bold mb-6">Настройки</h1>
      <SettingsClient profile={profile} />
    </div>
  )
}
