'use client'

import { useState, useTransition } from 'react'
import { getFoodEntries, deleteFoodEntry, getDatesWithEntries } from '@/lib/actions/entries'
import { AddEntryDialog } from './AddEntryDialog'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Calendar, CalendarDayButton } from '@/components/ui/calendar'
import { Button } from '@/components/ui/button'
import { CalendarIcon, Plus, Pencil, Trash2, UtensilsCrossed } from 'lucide-react'
import { useApp } from '@/lib/app-context'
import type { FoodEntry, Profile } from '@/types'

type Props = {
  initialEntries: FoodEntry[]
  initialDate: string
  profile: Profile | null
  initialMarkedDates: string[]
}

function fmt(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

type NutrientBarProps = {
  label: string
  eaten: number
  goal: number | null
  color: string
}
function NutrientBar({ label, eaten, goal, color }: NutrientBarProps) {
  const pct = goal ? Math.min((eaten / goal) * 100, 100) : 0
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">
          {eaten}{goal ? ` / ${goal}` : ''}
          {label !== 'ккал' ? ' г' : ''}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function DiaryClient({ initialEntries, initialDate, profile, initialMarkedDates }: Props) {
  const { t, lang } = useApp()
  const d = t.diary

  const [date, setDate] = useState(initialDate)
  const [calOpen, setCalOpen] = useState(false)
  const [entries, setEntries] = useState(initialEntries)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<FoodEntry | undefined>()
  const [markedDates, setMarkedDates] = useState(initialMarkedDates)
  const [, startTransition] = useTransition()
  const today = fmt(new Date())
  const markedSet = new Set(markedDates)

  function displayDate(iso: string) {
    if (iso === today) return d.today
    const yesterday = fmt(new Date(Date.now() - 86400000))
    if (iso === yesterday) return d.yesterday
    return new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'uk' ? 'uk' : 'ru', { day: 'numeric', month: 'long' })
  }

  function changeDate(delta: number) {
    const next = fmt(new Date(new Date(date + 'T12:00:00').getTime() + delta * 86400000))
    goToDate(next)
  }

  function goToDate(next: string) {
    if (next > today) return
    setDate(next)
    setCalOpen(false)
    startTransition(async () => {
      const data = await getFoodEntries(next)
      setEntries(data as FoodEntry[])
    })
  }

  function handleClose() {
    setDialogOpen(false)
    setEditEntry(undefined)
    startTransition(async () => {
      const data = await getFoodEntries(date)
      setEntries(data as FoodEntry[])
      if (data.length > 0) {
        setMarkedDates(prev => prev.includes(date) ? prev : [...prev, date])
      } else {
        setMarkedDates(prev => prev.filter(d => d !== date))
      }
    })
  }

  async function handleDelete(entry: FoodEntry) {
    if (!confirm(d.deleteConfirm)) return
    await deleteFoodEntry(entry.id)
    setEntries(prev => {
      const next = prev.filter(e => e.id !== entry.id)
      if (next.length === 0) setMarkedDates(m => m.filter(x => x !== date))
      return next
    })
  }

  async function handleMonthChange(month: Date) {
    const dates = await getDatesWithEntries(month.getFullYear(), month.getMonth() + 1)
    setMarkedDates(prev => {
      const combined = new Set([...prev, ...dates])
      return [...combined]
    })
  }

  const totals = entries.reduce(
    (acc, e) => ({
      calories: acc.calories + e.calories,
      protein:  acc.protein  + e.protein,
      fat:      acc.fat      + e.fat,
      carbs:    acc.carbs    + e.carbs,
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0 }
  )

  const round = (n: number) => Math.round(n * 10) / 10

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => changeDate(-1)} className="rounded-lg p-2 hover:bg-muted transition-colors">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
        </button>

        <Popover open={calOpen} onOpenChange={setCalOpen}>
          <PopoverTrigger className="flex items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-muted transition-colors">
            <CalendarIcon size={15} className="text-muted-foreground" />
            <span className="font-semibold">{displayDate(date)}</span>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="center">
            <Calendar
              mode="single"
              selected={new Date(date + 'T12:00:00')}
              onSelect={d => d && goToDate(fmt(d))}
              disabled={{ after: new Date() }}
              onMonthChange={handleMonthChange}
              components={{
                DayButton: ({ children, day, modifiers, ...rest }) => {
                  const iso = fmt(day.date)
                  return (
                    <CalendarDayButton day={day} modifiers={modifiers} {...rest}>
                      {children}
                      {!markedSet.has(iso) && !modifiers.outside && !modifiers.disabled && (
                        <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-muted-foreground/40" />
                      )}
                    </CalendarDayButton>
                  )
                },
              }}
            />
          </PopoverContent>
        </Popover>

        <button
          onClick={() => changeDate(1)}
          disabled={date >= today}
          className="rounded-lg p-2 hover:bg-muted transition-colors disabled:opacity-30"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
        </button>
      </div>

      <div className="rounded-xl border bg-card p-4 space-y-3">
        <NutrientBar label={d.nutrients.cal}     eaten={round(totals.calories)} goal={profile?.goal_calories ?? null} color="bg-orange-400" />
        <NutrientBar label={d.nutrients.protein} eaten={round(totals.protein)}  goal={profile?.goal_protein  ?? null} color="bg-blue-400" />
        <NutrientBar label={d.nutrients.fat}     eaten={round(totals.fat)}      goal={profile?.goal_fat      ?? null} color="bg-yellow-400" />
        <NutrientBar label={d.nutrients.carbs}   eaten={round(totals.carbs)}    goal={profile?.goal_carbs    ?? null} color="bg-green-400" />
        {!profile?.goal_calories && (
          <p className="text-xs text-muted-foreground text-center pt-1">
            {d.setGoals}{' '}
            <a href="/settings" className="underline underline-offset-2">{d.settingsLink}</a>
          </p>
        )}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="font-medium">{d.eaten}</h3>
        <Button size="sm" onClick={() => { setEditEntry(undefined); setDialogOpen(true) }}>
          <Plus size={15} className="mr-1" /> {d.add}
        </Button>
      </div>

      {entries.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-muted-foreground">
          <UtensilsCrossed size={36} strokeWidth={1.2} />
          <p className="text-sm">{d.empty}</p>
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-muted/50 px-3 py-2.5 grid grid-cols-4 gap-2 text-center">
            {[
              { label: d.nutrients.cal,     value: round(totals.calories) },
              { label: d.nutrients.protein, value: round(totals.protein) },
              { label: d.nutrients.fat,     value: round(totals.fat) },
              { label: d.nutrients.carbs,   value: round(totals.carbs) },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-sm font-semibold">{value}</p>
                <p className="text-xs text-muted-foreground">{label}</p>
              </div>
            ))}
          </div>

          <ul className="space-y-2">
            {entries.map((entry, i) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 hover:scale-[1.01] animate-in fade-in-0 slide-in-from-bottom-2"
                style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}
              >
                {entry.dish?.photo_url ? (
                  <img src={entry.dish.photo_url} alt={entry.dish.name} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <UtensilsCrossed size={16} />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{entry.dish?.name ?? entry.entry_name ?? '—'}</p>
                  <div className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    {entry.dish_id && <span>{entry.grams} г</span>}
                    <span className="text-foreground font-medium">{round(entry.calories)} {d.nutrients.cal}</span>
                    <span>Б{round(entry.protein)}</span>
                    <span>Ж{round(entry.fat)}</span>
                    <span>У{round(entry.carbs)}</span>
                  </div>
                  {entry.note && !entry.dish_id && (
                    <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{entry.note}</p>
                  )}
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => { setEditEntry(entry); setDialogOpen(true) }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => handleDelete(entry)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={open => { if (!open) handleClose() }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editEntry ? d.editEntry : d.addEntry}</DialogTitle>
          </DialogHeader>
          <AddEntryDialog date={date} editEntry={editEntry} onClose={handleClose} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
