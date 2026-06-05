'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { addDish, updateDish } from '@/lib/actions/dishes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ImagePlus, X } from 'lucide-react'
import type { Dish } from '@/types'

type Props = {
  dish?: Dish
  onClose: () => void
}

export function DishForm({ dish, onClose }: Props) {
  const [name, setName] = useState(dish?.name ?? '')
  const [calories, setCalories] = useState(dish?.calories?.toString() ?? '')
  const [protein, setProtein] = useState(dish?.protein?.toString() ?? '')
  const [fat, setFat] = useState(dish?.fat?.toString() ?? '')
  const [carbs, setCarbs] = useState(dish?.carbs?.toString() ?? '')
  const [gramsPerUnit, setGramsPerUnit] = useState(dish?.grams_per_unit?.toString() ?? '')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(dish?.photo_url ?? null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  async function uploadPhoto(userId: string): Promise<string | null> {
    if (!photoFile) return dish?.photo_url ?? null
    const ext = photoFile.name.split('.').pop()
    const path = `${userId}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('dish-photos').upload(path, photoFile)
    if (error) throw new Error(error.message)
    const { data } = supabase.storage.from('dish-photos').getPublicUrl(path)
    return data.publicUrl
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Unauthorized')

      const photo_url = await uploadPhoto(user.id)
      const payload = {
        name: name.trim(),
        calories: parseFloat(calories),
        protein: parseFloat(protein),
        fat: parseFloat(fat),
        carbs: parseFloat(carbs),
        photo_url,
        grams_per_unit: gramsPerUnit ? parseFloat(gramsPerUnit) : null,
      }

      if (dish) {
        await updateDish(dish.id, payload)
      } else {
        await addDish(payload)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Фото */}
      <div className="flex flex-col items-center gap-2">
        <label htmlFor="photo" className="cursor-pointer">
          {photoPreview ? (
            <div className="relative">
              <img
                src={photoPreview}
                alt="preview"
                className="h-32 w-32 rounded-xl object-cover border"
              />
              <button
                type="button"
                onClick={(e) => { e.preventDefault(); setPhotoFile(null); setPhotoPreview(null) }}
                className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-white"
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <div className="flex h-32 w-32 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-muted-foreground hover:border-primary hover:text-primary transition-colors">
              <ImagePlus size={28} />
              <span className="text-xs">Фото</span>
            </div>
          )}
        </label>
        <input id="photo" type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
      </div>

      {/* Название */}
      <div className="space-y-1.5">
        <Label htmlFor="name">Название блюда</Label>
        <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Греческий салат" required />
      </div>

      {/* КБЖУ на 100г */}
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">На 100 г</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="calories">Калории (ккал)</Label>
          <Input id="calories" type="number" min="0" step="0.1" value={calories} onChange={e => setCalories(e.target.value)} placeholder="200" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="protein">Белки (г)</Label>
          <Input id="protein" type="number" min="0" step="0.1" value={protein} onChange={e => setProtein(e.target.value)} placeholder="15" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fat">Жиры (г)</Label>
          <Input id="fat" type="number" min="0" step="0.1" value={fat} onChange={e => setFat(e.target.value)} placeholder="10" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="carbs">Углеводы (г)</Label>
          <Input id="carbs" type="number" min="0" step="0.1" value={carbs} onChange={e => setCarbs(e.target.value)} placeholder="20" required />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="gpu">
          1 штука = <span className="text-muted-foreground font-normal">г</span>
          <span className="ml-1 text-xs text-muted-foreground">(необов'язково)</span>
        </Label>
        <Input id="gpu" type="number" min="1" step="1" value={gramsPerUnit} onChange={e => setGramsPerUnit(e.target.value)} placeholder="напр. 150" />
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2 pt-1">
        <Button type="button" variant="outline" className="flex-1" onClick={onClose}>Отмена</Button>
        <Button type="submit" className="flex-1" disabled={loading}>
          {loading ? 'Сохраняем...' : dish ? 'Сохранить' : 'Добавить'}
        </Button>
      </div>
    </form>
  )
}
