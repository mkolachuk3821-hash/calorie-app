'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getProfile() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  return data
}

export async function exportUserData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const [{ data: entries }, { data: dishes }] = await Promise.all([
    supabase.from('food_entries').select('*, dish:dishes(name)').eq('user_id', user.id).order('date', { ascending: false }),
    supabase.from('dishes').select('*').eq('user_id', user.id).order('name'),
  ])

  return {
    entries: (entries ?? []) as Array<{
      date: string; dish?: { name: string } | null; entry_name: string | null
      grams: number; calories: number; protein: number; fat: number; carbs: number
    }>,
    dishes: (dishes ?? []) as Array<{
      name: string; calories: number; protein: number; fat: number; carbs: number; grams_per_unit: number | null
    }>,
  }
}

export async function updateProfile(goals: {
  goal_calories: number
  goal_protein: number
  goal_fat: number
  goal_carbs: number
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('profiles')
    .update({ ...goals, updated_at: new Date().toISOString() })
    .eq('id', user.id)
  if (error) throw new Error(error.message)
  revalidatePath('/diary')
  revalidatePath('/settings')
}
