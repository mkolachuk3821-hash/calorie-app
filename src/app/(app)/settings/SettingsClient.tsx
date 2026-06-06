'use client'

import { useState } from 'react'
import { updateProfile, exportUserData } from '@/lib/actions/profile'
import { createClient } from '@/lib/supabase/client'
import { useApp } from '@/lib/app-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LogOut, Sun, Moon, Download } from 'lucide-react'
import type { Profile } from '@/types'

type Props = { profile: Profile | null }

export function SettingsClient({ profile }: Props) {
  const { t, theme, toggleTheme, lang, toggleLang } = useApp()
  const s = t.settings

  const [calories, setCalories] = useState(profile?.goal_calories?.toString() ?? '')
  const [protein, setProtein]   = useState(profile?.goal_protein?.toString()  ?? '')
  const [fat, setFat]           = useState(profile?.goal_fat?.toString()       ?? '')
  const [carbs, setCarbs]       = useState(profile?.goal_carbs?.toString()     ?? '')
  const [loading, setLoading]   = useState(false)
  const [saved, setSaved]       = useState(false)
  const [exporting, setExporting] = useState(false)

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

  async function handleExport() {
    setExporting(true)
    try {
      const { entries, dishes } = await exportUserData()

      const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`

      const dishesRows = [
        ['Назва', 'Калорії', 'Білки', 'Жири', 'Вуглеводи', 'г/шт'].map(esc).join(','),
        ...dishes.map(d => [d.name, d.calories, d.protein, d.fat, d.carbs, d.grams_per_unit ?? ''].map(esc).join(',')),
      ]

      const byDate = new Map<string, { calories: number; protein: number; fat: number; carbs: number }>()
      for (const e of entries) {
        const prev = byDate.get(e.date) ?? { calories: 0, protein: 0, fat: 0, carbs: 0 }
        byDate.set(e.date, {
          calories: Math.round((prev.calories + e.calories) * 10) / 10,
          protein:  Math.round((prev.protein  + e.protein)  * 10) / 10,
          fat:      Math.round((prev.fat      + e.fat)      * 10) / 10,
          carbs:    Math.round((prev.carbs    + e.carbs)    * 10) / 10,
        })
      }

      const entriesRows = [
        ['Дата', 'Калорії', 'Білки', 'Жири', 'Вуглеводи'].map(esc).join(','),
        ...[...byDate.entries()]
          .sort(([a], [b]) => b.localeCompare(a))
          .map(([date, t]) => [date, t.calories, t.protein, t.fat, t.carbs].map(esc).join(',')),
      ]

      const csv = [
        'СТРАВИ',
        ...dishesRows,
        '',
        'ЩОДЕННИК',
        ...entriesRows,
      ].join('\n')

      const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `kbju-export-${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wide">{s.dailyGoals}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="s-cal">{s.calories}</Label>
            <Input id="s-cal" type="number" min="0" value={calories} onChange={e => setCalories(e.target.value)} placeholder="2000" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-prot">{s.protein}</Label>
            <Input id="s-prot" type="number" min="0" value={protein} onChange={e => setProtein(e.target.value)} placeholder="120" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-fat">{s.fat}</Label>
            <Input id="s-fat" type="number" min="0" value={fat} onChange={e => setFat(e.target.value)} placeholder="70" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-carbs">{s.carbs}</Label>
            <Input id="s-carbs" type="number" min="0" value={carbs} onChange={e => setCarbs(e.target.value)} placeholder="250" required />
          </div>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? s.saving : saved ? s.saved : s.saveGoals}
        </Button>
      </form>

      {/* Тема */}
      <div className="border-t pt-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">{s.theme}</p>
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-muted"
          >
            {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
            {theme === 'dark' ? (lang === 'uk' ? 'Темна' : 'Тёмная') : (lang === 'uk' ? 'Світла' : 'Светлая')}
          </button>
        </div>

        {/* Мова */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">{s.language}</p>
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors hover:bg-muted"
          >
            {lang === 'uk' ? '🇺🇦 УКР' : '🇷🇺 РУС'}
          </button>
        </div>

        {/* Експорт */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">{s.export}</p>
          <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
            <Download size={14} className="mr-1.5" />
            {exporting ? s.exporting : s.exportBtn}
          </Button>
        </div>
      </div>

      <div className="border-t pt-4">
        <Button variant="outline" className="w-full text-destructive hover:text-destructive" onClick={handleSignOut}>
          <LogOut size={16} className="mr-2" />
          {s.signOut}
        </Button>
      </div>
    </div>
  )
}
