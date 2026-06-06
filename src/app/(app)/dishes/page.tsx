import { createClient } from '@/lib/supabase/server'
import { getDishes } from '@/lib/actions/dishes'
import { DishesClient } from './DishesClient'
import { PageTitle } from '@/components/layout/PageTitle'

export default async function DishesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const dishes = await getDishes()

  return (
    <div>
      <PageTitle page="dishes" />
      <DishesClient initialDishes={dishes} userId={user!.id} />
    </div>
  )
}
