'use server'

import { createClient } from '@/lib/supabase/server'

export type StatPoint = {
  date: string
  calories: number
  protein: number
  fat: number
  carbs: number
}

export async function getStatsData(days: number): Promise<StatPoint[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const from = new Date()
  from.setDate(from.getDate() - days + 1)
  const fromStr = from.toISOString().split('T')[0]
  const toStr = new Date().toISOString().split('T')[0]

  const { data, error } = await supabase
    .from('food_entries')
    .select('date, calories, protein, fat, carbs')
    .eq('user_id', user.id)
    .gte('date', fromStr)
    .lte('date', toStr)
    .order('date')

  if (error || !data) return []

  // Aggregate by date
  const map = new Map<string, StatPoint>()
  for (const row of data) {
    const existing = map.get(row.date) ?? { date: row.date, calories: 0, protein: 0, fat: 0, carbs: 0 }
    map.set(row.date, {
      date: row.date,
      calories: Math.round((existing.calories + row.calories) * 10) / 10,
      protein:  Math.round((existing.protein  + row.protein)  * 10) / 10,
      fat:      Math.round((existing.fat       + row.fat)      * 10) / 10,
      carbs:    Math.round((existing.carbs     + row.carbs)    * 10) / 10,
    })
  }

  // Fill missing dates with 0
  const result: StatPoint[] = []
  const cursor = new Date(fromStr + 'T12:00:00')
  const end = new Date(toStr + 'T12:00:00')
  while (cursor <= end) {
    const d = cursor.toISOString().split('T')[0]
    result.push(map.get(d) ?? { date: d, calories: 0, protein: 0, fat: 0, carbs: 0 })
    cursor.setDate(cursor.getDate() + 1)
  }

  return result
}
