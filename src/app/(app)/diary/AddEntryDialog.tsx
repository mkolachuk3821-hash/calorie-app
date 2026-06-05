'use client'

import { useState, useTransition } from 'react'
import { getDishes } from '@/lib/actions/dishes'
import { addFoodEntry, updateFoodEntry } from '@/lib/actions/entries'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Search, UtensilsCrossed, ChevronLeft } from 'lucide-react'
import type { Dish, FoodEntry } from '@/types'

type Props = {
  date: string
  editEntry?: FoodEntry
  onClose: () => void
}

type Step = 'search' | 'grams'

export function AddEntryDialog({ date, editEntry, onClose }: Props) {
  const [step, setStep] = useState<Step>(editEntry ? 'grams' : 'search')
  const [query, setQuery] = useState('')
  const [dishes, setDishes] = useState<Dish[]>([])
  const [selectedDish, setSelectedDish] = useState<Dish | null>(
    editEntry ? (editEntry.dish as Dish) : null
  )
  const [grams, setGrams] = useState(editEntry?.grams?.toString() ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function handleSearch(value: string) {
    setQuery(value)
    startTransition(async () => {
      const results = await getDishes(value)
      setDishes(results)
    })
  }

  function selectDish(dish: Dish) {
    setSelectedDish(dish)
    setGrams(dish.grams_per_unit ? dish.grams_per_unit.toString() : '100')
    setStep('grams')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedDish) return
    setLoading(true)
    setError(null)
    try {
      if (editEntry) {
        await updateFoodEntry(editEntry.id, parseFloat(grams))
      } else {
        await addFoodEntry(selectedDish.id, date, parseFloat(grams))
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка')
    } finally {
      setLoading(false)
    }
  }

  const gramsNum = parseFloat(grams) || 0
  const preview = selectedDish && gramsNum > 0 ? {
    calories: Math.round(selectedDish.calories * gramsNum / 100 * 10) / 10,
    protein:  Math.round(selectedDish.protein  * gramsNum / 100 * 10) / 10,
    fat:      Math.round(selectedDish.fat      * gramsNum / 100 * 10) / 10,
    carbs:    Math.round(selectedDish.carbs    * gramsNum / 100 * 10) / 10,
  } : null

  if (step === 'search') {
    return (
      <div className="space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Поиск блюда..."
            className="pl-9"
          />
        </div>
        <ul className="max-h-72 overflow-y-auto space-y-1 -mx-1">
          {dishes.length === 0 && query.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Начните вводить название</p>
          )}
          {dishes.length === 0 && query.length > 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Ничего не найдено</p>
          )}
          {dishes.map(dish => (
            <li key={dish.id}>
              <button
                type="button"
                onClick={() => selectDish(dish)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted text-left transition-colors"
              >
                {dish.photo_url ? (
                  <img src={dish.photo_url} alt={dish.name} className="h-10 w-10 rounded-md object-cover shrink-0" />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                    <UtensilsCrossed size={16} />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{dish.name}</p>
                  <p className="text-xs text-muted-foreground">{dish.calories} ккал · Б{dish.protein} Ж{dish.fat} У{dish.carbs} на 100г</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!editEntry && (
        <button
          type="button"
          onClick={() => setStep('search')}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft size={16} /> Назад
        </button>
      )}

      {selectedDish && (
        <div className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
          {selectedDish.photo_url ? (
            <img src={selectedDish.photo_url} alt={selectedDish.name} className="h-12 w-12 rounded-lg object-cover shrink-0" />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted">
              <UtensilsCrossed size={18} className="text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="font-medium">{selectedDish.name}</p>
            <p className="text-xs text-muted-foreground">{selectedDish.calories} ккал на 100г</p>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="grams">Сколько грамм съели?</Label>
        <Input
          id="grams"
          autoFocus
          type="number"
          min="1"
          step="1"
          value={grams}
          onChange={e => setGrams(e.target.value)}
          placeholder="150"
          required
        />
      </div>

      {preview && (
        <div className="rounded-xl bg-muted/50 px-3 py-2.5 grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'ккал', value: preview.calories },
            { label: 'белки', value: preview.protein },
            { label: 'жиры', value: preview.fat },
            { label: 'угл', value: preview.carbs },
          ].map(({ label, value }) => (
            <div key={label}>
              <p className="text-sm font-semibold">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Отмена</Button>
        <Button type="submit" className="flex-1" disabled={loading || !grams}>
          {loading ? 'Сохраняем...' : editEntry ? 'Сохранить' : 'Добавить'}
        </Button>
      </div>
    </form>
  )
}
