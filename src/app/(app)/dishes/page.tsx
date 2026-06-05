import { createClient } from '@/lib/supabase/server'
import { getDishes } from '@/lib/actions/dishes'
import { DishesClient } from './DishesClient'

export default async function DishesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const dishes = await getDishes()

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">База блюд</h1>
      <DishesClient initialDishes={dishes} userId={user!.id} />
    </div>
  )
}
