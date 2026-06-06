'use client'

import { useState, useTransition, useCallback } from 'react'
import { getDishes, deleteDish } from '@/lib/actions/dishes'
import { DishForm } from './DishForm'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Search, Plus, Pencil, Trash2, UtensilsCrossed } from 'lucide-react'
import { useApp } from '@/lib/app-context'
import type { Dish } from '@/types'

type Props = {
  initialDishes: Dish[]
  userId: string
}

export function DishesClient({ initialDishes, userId }: Props) {
  const { t } = useApp()
  const d = t.dishes

  const [dishes, setDishes] = useState(initialDishes)
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editDish, setEditDish] = useState<Dish | undefined>()
  const [isPending, startTransition] = useTransition()

  const handleSearch = useCallback((value: string) => {
    setSearch(value)
    startTransition(async () => {
      const results = await getDishes(value)
      setDishes(results)
    })
  }, [])

  function handleClose() {
    setFormOpen(false)
    setEditDish(undefined)
    startTransition(async () => {
      const results = await getDishes(search)
      setDishes(results)
    })
  }

  async function handleDelete(dish: Dish) {
    if (!confirm(d.deleteConfirm(dish.name))) return
    await deleteDish(dish.id)
    setDishes(prev => prev.filter(x => x.id !== dish.id))
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder={d.searchPlaceholder}
            className="pl-9"
          />
        </div>
        <Button size="icon" onClick={() => { setEditDish(undefined); setFormOpen(true) }}>
          <Plus size={18} />
        </Button>
      </div>

      {dishes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
          <UtensilsCrossed size={40} strokeWidth={1.2} />
          <p className="text-sm">{search ? d.notFound : d.empty}</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {dishes.map((dish, i) => (
            <li
              key={dish.id}
              className="flex gap-3 rounded-xl border bg-card p-3 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-in fade-in-0 slide-in-from-bottom-2"
              style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'both' }}
            >
              {dish.photo_url ? (
                <img src={dish.photo_url} alt={dish.name} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <UtensilsCrossed size={20} strokeWidth={1.2} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{dish.name}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{dish.calories} ккал</span>
                  <span>Б {dish.protein}г</span>
                  <span>Ж {dish.fat}г</span>
                  <span>У {dish.carbs}г</span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{d.per100}</p>
              </div>
              {dish.user_id === userId && (
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    onClick={() => { setEditDish(dish); setFormOpen(true) }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(dish)}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={formOpen} onOpenChange={open => { if (!open) handleClose() }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editDish ? d.editDish : d.newDish}</DialogTitle>
          </DialogHeader>
          <DishForm dish={editDish} onClose={handleClose} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
