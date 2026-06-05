'use client'

import { useState } from 'react'
import { updateProfile } from '@/lib/actions/profile'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LogOut } from 'lucide-react'
import type { Profile } from '@/types'

type Props = { profile: Profile | null }

export function SettingsClient({ profile }: Props) {
  const [calories, setCalories] = useState(profile?.goal_calories?.toString() ?? '')
  const [protein, setProtein]   = useState(profile?.goal_protein?.toString()  ?? '')
  const [fat, setFat]           = useState(profile?.goal_fat?.toString()       ?? '')
  const [carbs, setCarbs]       = useState(profile?.goal_carbs?.toString()     ?? '')
  const [loading, setLoading]   = useState(false)
  const [saved, setSaved]       = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setSaved(false)
    await updateProfile({
      goal_calories: parseFloat(calories),
      goal_protein:  parseFloat(protein),
      goal_fat:      parseFloat(fat),
      goal_carbs:    parseFloat(carbs),
    })
    setLoading(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/login'
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wide">Дневные нормы</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="s-cal">Калории (ккал)</Label>
            <Input id="s-cal" type="number" min="0" value={calories} onChange={e => setCalories(e.target.value)} placeholder="2000" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-prot">Белки (г)</Label>
            <Input id="s-prot" type="number" min="0" value={protein} onChange={e => setProtein(e.target.value)} placeholder="120" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-fat">Жиры (г)</Label>
            <Input id="s-fat" type="number" min="0" value={fat} onChange={e => setFat(e.target.value)} placeholder="70" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-carbs">Углеводы (г)</Label>
            <Input id="s-carbs" type="number" min="0" value={carbs} onChange={e => setCarbs(e.target.value)} placeholder="250" required />
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? 'Сохраняем...' : saved ? '✓ Сохранено' : 'Сохранить нормы'}
        </Button>
      </form>

      <div className="border-t pt-4">
        <Button variant="outline" className="w-full text-destructive hover:text-destructive" onClick={handleSignOut}>
          <LogOut size={16} className="mr-2" />
          Выйти из аккаунта
        </Button>
      </div>
    </div>
  )
}
