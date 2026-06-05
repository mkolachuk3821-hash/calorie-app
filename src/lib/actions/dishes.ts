'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function getDishes(search?: string) {
  const supabase = await createClient()
  let query = supabase
    .from('dishes')
    .select('*')
    .order('name')

  if (search && search.trim()) {
    query = query.ilike('name', `%${search.trim()}%`)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data
}

export async function addDish(formData: {
  name: string
  calories: number
  protein: number
  fat: number
  carbs: number
  photo_url?: string | null
  grams_per_unit?: number | null
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase.from('dishes').insert({
    ...formData,
    user_id: user.id,
  })
  if (error) throw new Error(error.message)
  revalidatePath('/dishes')
}

export async function updateDish(id: string, formData: {
  name: string
  calories: number
  protein: number
  fat: number
  carbs: number
  photo_url?: string | null
  grams_per_unit?: number | null
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('dishes')
    .update(formData)
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw new Error(error.message)
  revalidatePath('/dishes')
}

export async function deleteDish(id: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: dish } = await supabase
    .from('dishes')
    .select('photo_url')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (dish?.photo_url) {
    const path = dish.photo_url.split('/dish-photos/')[1]
    if (path) await supabase.storage.from('dish-photos').remove([path])
  }

  const { error } = await supabase
    .from('dishes')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)
  if (error) throw new Error(error.message)
  revalidatePath('/dishes')
}
