'use client'

import { useState, useEffect, useRef } from 'react'
import { getDishes } from '@/lib/actions/dishes'
import { addFoodEntry, updateFoodEntry, getFrequentDishes } from '@/lib/actions/entries'
import { useApp } from '@/lib/app-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Search, UtensilsCrossed, ChevronLeft, Clock } from 'lucide-react'
import type { Dish, FoodEntry } from '@/types'

type Props = {
  date: string
  editEntry?: FoodEntry
  onClose: () => void
}

type Step = 'search' | 'grams'
type Unit = 'г' | 'шт'

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

function findFuzzySuggestion(query: string, allDishes: Dish[]): Dish | null {
  const q = query.toLowerCase()
  let best: Dish | null = null
  let bestScore = Infinity
  for (const dish of allDishes) {
    const name = dish.name.toLowerCase()
    const dist = levenshtein(q, name.slice(0, q.length + 2))
    const threshold = Math.max(2, Math.floor(q.length * 0.4))
    if (dist < bestScore && dist <= threshold) {
      bestScore = dist
      best = dish
    }
  }
  return best
}

export function AddEntryDialog({ date, editEntry, onClose }: Props) {
  const { t } = useApp()
  const a = t.addEntry
  const [step, setStep] = useState<Step>(editEntry ? 'grams' : 'search')
  const [query, setQuery] = useState('')
  const [dishes, setDishes] = useState<Dish[]>([])
  const [frequentDishes, setFrequentDishes] = useState<Dish[]>([])
  const [allDishes, setAllDishes] = useState<Dish[]>([])
  const [fuzzySuggestion, setFuzzySuggestion] = useState<Dish | null>(null)
  const [selectedDish, setSelectedDish] = useState<Dish | null>(
    editEntry ? (editEntry.dish as Dish) : null
  )
  const [grams, setGrams] = useState(editEntry?.grams?.toString() ?? '')
  const [unit, setUnit] = useState<Unit>('г')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const allDishesLoaded = useRef(false)

  useEffect(() => {
    if (step !== 'search' || editEntry) return
    // Завантажуємо всі страви один раз для клієнтського пошуку
    getDishes('').then(all => {
      setAllDishes(all)
      allDishesLoaded.current = true
    })
    getFrequentDishes(5).then(setFrequentDishes)
  }, [step, editEntry])

  function handleSearch(value: string) {
    setQuery(value)
    setFuzzySuggestion(null)
    if (!value.trim()) {
      setDishes([])
      return
    }
    const q = value.toLowerCase()
    const results = allDishes.filter(d => d.name.toLowerCase().includes(q))
    setDishes(results)
    if (results.length === 0) {
      setFuzzySuggestion(findFuzzySuggestion(value, allDishes))
    }
  }

  function selectDish(dish: Dish) {
    setSelectedDish(dish)
    setUnit('г')
    setGrams(dish.grams_per_unit ? dish.grams_per_unit.toString() : '100')
    setStep('grams')
  }

  function handleUnitChange(newUnit: Unit) {
    if (!selectedDish?.grams_per_unit) return
    const val = parseFloat(grams) || 0
    if (newUnit === 'шт' && unit === 'г') {
      setGrams(val > 0 ? String(Math.round(val / selectedDish.grams_per_unit)) : '1')
    } else if (newUnit === 'г' && unit === 'шт') {
      setGrams(val > 0 ? String(Math.round(val * selectedDish.grams_per_unit)) : selectedDish.grams_per_unit.toString())
    }
    setUnit(newUnit)
  }

  const actualGrams = unit === 'шт' && selectedDish?.grams_per_unit
    ? (parseFloat(grams) || 0) * selectedDish.grams_per_unit
    : parseFloat(grams) || 0

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedDish) return
    setLoading(true)
    setError(null)
    try {
      if (editEntry) {
        await updateFoodEntry(editEntry.id, actualGrams)
      } else {
        await addFoodEntry(selectedDish.id, date, actualGrams)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Помилка')
    } finally {
      setLoading(false)
    }
  }

  const preview = selectedDish && actualGrams > 0 ? {
    calories: Math.round(selectedDish.calories * actualGrams / 100 * 10) / 10,
    protein:  Math.round(selectedDish.protein  * actualGrams / 100 * 10) / 10,
    fat:      Math.round(selectedDish.fat      * actualGrams / 100 * 10) / 10,
    carbs:    Math.round(selectedDish.carbs    * actualGrams / 100 * 10) / 10,
  } : null

  if (step === 'search') {
    const showFrequent = query.length === 0 && frequentDishes.length > 0
    const showResults = query.length > 0

    return (
      <div className="space-y-3">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoFocus
            value={query}
            onChange={e => handleSearch(e.target.value)}
            placeholder={a.searchPlaceholder}
            className="pl-9"
          />
        </div>

        {showFrequent && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Clock size={12} /> {a.frequentLabel}
            </p>
            <ul className="space-y-1 -mx-1">
              {frequentDishes.map((dish, i) => (
                <li key={dish.id} className="animate-in fade-in-0 slide-in-from-bottom-1" style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'both' }}>
                  <button
                    type="button"
                    onClick={() => selectDish(dish)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted text-left transition-all duration-150 hover:scale-[1.01] active:scale-[0.99]"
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
        )}

        {showResults && (
          <ul className="max-h-72 overflow-y-auto space-y-1 -mx-1">
            {dishes.length === 0 && !fuzzySuggestion && (
              <p className="py-8 text-center text-sm text-muted-foreground">{a.notFound}</p>
            )}
            {dishes.length === 0 && fuzzySuggestion && (
              <div className="py-3 space-y-2">
                <p className="text-center text-sm text-muted-foreground">{a.notFound}</p>
                <p className="text-center text-xs text-muted-foreground">{a.didYouMean}</p>
                <button
                  type="button"
                  onClick={() => selectDish(fuzzySuggestion)}
                  className="flex w-full items-center gap-3 rounded-lg border border-dashed px-2 py-2 hover:bg-muted text-left transition-all duration-150"
                >
                  {fuzzySuggestion.photo_url ? (
                    <img src={fuzzySuggestion.photo_url} alt={fuzzySuggestion.name} className="h-10 w-10 rounded-md object-cover shrink-0" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <UtensilsCrossed size={16} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{fuzzySuggestion.name}</p>
                    <p className="text-xs text-muted-foreground">{fuzzySuggestion.calories} ккал · Б{fuzzySuggestion.protein} Ж{fuzzySuggestion.fat} У{fuzzySuggestion.carbs} на 100г</p>
                  </div>
                </button>
              </div>
            )}
            {dishes.map((dish, i) => (
              <li key={dish.id} className="animate-in fade-in-0 slide-in-from-bottom-1" style={{ animationDelay: `${i * 30}ms`, animationFillMode: 'both' }}>
                <button
                  type="button"
                  onClick={() => selectDish(dish)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted text-left transition-all duration-150 hover:scale-[1.01] active:scale-[0.99]"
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
        )}

        {!showFrequent && !showResults && (
          <p className="py-8 text-center text-sm text-muted-foreground">{a.startTyping}</p>
        )}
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
          <ChevronLeft size={16} /> {a.back}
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
            <p className="text-xs text-muted-foreground">{selectedDish.calories} {a.perHundred}</p>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="grams">
            {unit === 'шт' ? a.unitsLabel : a.gramsLabel}
          </Label>
          {selectedDish?.grams_per_unit && !editEntry && (
            <div className="flex rounded-lg border overflow-hidden text-xs">
              {(['г', 'шт'] as Unit[]).map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleUnitChange(u)}
                  className={`px-3 py-1 transition-colors ${unit === u ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                >
                  {u}
                </button>
              ))}
            </div>
          )}
        </div>
        <Input
          id="grams"
          autoFocus
          type="number"
          min="0.1"
          step={unit === 'шт' ? '1' : '0.1'}
          value={grams}
          onChange={e => setGrams(e.target.value)}
          placeholder={unit === 'шт' ? '1' : '150'}
          required
        />
        {unit === 'шт' && selectedDish?.grams_per_unit && actualGrams > 0 && (
          <p className="text-xs text-muted-foreground">= {actualGrams} г</p>
        )}
      </div>

      {preview && (
        <div className="rounded-xl bg-muted/50 px-3 py-2.5 grid grid-cols-4 gap-2 text-center">
          {([
            { key: 'cal', value: preview.calories },
            { key: 'protein', value: preview.protein },
            { key: 'fat', value: preview.fat },
            { key: 'carbs', value: preview.carbs },
          ] as const).map(({ key, value }) => (
            <div key={key}>
              <p className="text-sm font-semibold">{value}</p>
              <p className="text-xs text-muted-foreground">{t.diary.nutrients[key]}</p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose}>{a.cancel}</Button>
        <Button type="submit" className="flex-1" disabled={loading || !grams}>
          {loading ? a.saving : editEntry ? a.save : a.add}
        </Button>
      </div>
    </form>
  )
}
