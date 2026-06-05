export type Profile = {
  id: string
  goal_calories: number | null
  goal_protein: number | null
  goal_fat: number | null
  goal_carbs: number | null
}

export type Dish = {
  id: string
  user_id: string
  name: string
  calories: number
  protein: number
  fat: number
  carbs: number
  photo_url: string | null
  grams_per_unit: number | null
  created_at: string
}

export type FoodEntry = {
  id: string
  user_id: string
  date: string
  dish_id: string | null
  dish?: Dish | null
  entry_name: string | null
  grams: number
  calories: number
  protein: number
  fat: number
  carbs: number
  note: string | null
  created_at: string
}

export type DayTotals = {
  calories: number
  protein: number
  fat: number
  carbs: number
}
