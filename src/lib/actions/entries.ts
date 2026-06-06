'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { Dish } from '@/types'

export async function getFoodEntries(date: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('food_entries')
    .select('*, dish:dishes(*)')
    .eq('date', date)
    .order('created_at')
  if (error) throw new Error(error.message)
  return data
}

export async function addFoodEntry(dishId: string, date: string, grams: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: dish, error: dishError } = await supabase
    .from('dishes')
    .select('calories, protein, fat, carbs')
    .eq('id', dishId)
    .single()
  if (dishError || !dish) throw new Error('Блюдо не найдено')

  const factor = grams / 100
  const { error } = await supabase.from('food_entries').insert({
    user_id: user.id,
    date,
    dish_id: dishId,
    grams,
    calories: Math.round(dish.calories * factor * 10) / 10,
    protein:  Math.round(dish.protein  * factor * 10) / 10,
    fat:      Math.round(dish.fat      * factor * 10) / 10,
    carbs:    Math.round(dish.carbs    * factor * 10) / 10,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/diary')
}

export async function updateFoodEntry(id: string, grams: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: entry, error: fetchError } = await supabase
    .from('food_entries')
    .select('dish:dishes(calories, protein, fat, carbs)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()
  if (fetchError || !entry) throw new Error('Запись не найдена')

  const dish = entry.dish as unknown as { calories: number; protein: number; fat: number; carbs: number }
  const factor = grams / 100
  const { error } = await supabase
    .from('food_entries')
    .update({
      grams,
      calories: Math.round(dish.calories * factor * 10) / 10,
      protein:  Math.round(dish.protein  * factor * 10) / 10,
      fat:      Math.round(dish.fat      * factor * 10) / 10,
      carbs:    Math.round(dish.carbs    * factor * 10) / 10,
    })
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw new Error(error.message)
  revalidatePath('/diary')
}

export async function getDatesWithEntries(year: number, month: number): Promise<string[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const start = new Date(year, month - 1, 1).toISOString().split('T')[0]
  const end   = new Date(year, month, 1).toISOString().split('T')[0]

  const { data } = await supabase
    .from('food_entries')
    .select('date')
    .eq('user_id', user.id)
    .gte('date', start)
    .lt('date', end)

  return [...new Set((data ?? []).map(e => e.date))]
}

export async function getFrequentDishes(limit = 5): Promise<Dish[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data: entries } = await supabase
    .from('food_entries')
    .select('dish_id')
    .eq('user_id', user.id)
    .not('dish_id', 'is', null)

  if (!entries || entries.length === 0) return []

  const counts = new Map<string, number>()
  for (const e of entries) {
    if (e.dish_id) counts.set(e.dish_id, (counts.get(e.dish_id) ?? 0) + 1)
  }

  const topIds = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id)

  const { data: dishes } = await supabase
    .from('dishes')
    .select('*')
    .in('id', topIds)

  const dishMap = new Map((dishes ?? []).map((d: Dish) => [d.id, d]))
  return topIds.map(id => dishMap.get(id)).filter(Boolean) as Dish[]
}

export async function deleteFoodEntry(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('food_entries')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw new Error(error.message)
  revalidatePath('/diary')
}
