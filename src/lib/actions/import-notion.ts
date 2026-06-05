'use server'

import fs from 'fs'
import { createClient } from '@/lib/supabase/server'

const CSV_FILES = [
  {
    key: 'apr-may',
    label: 'Квітень–Травень 2026',
    path: '/Users/masha/Desktop/claude code/🍓Nutrition Journal 🍓(Квітень-Травень) (1) 37219aad27f080c4bfd8cdb9540a468e.csv',
    year: 2026,
  },
  {
    key: 'jun',
    label: 'Червень 2026',
    path: '/Users/masha/Desktop/claude code/🎀Nutrition Journal 🎀(Червень) 37219aad27f080829983e2f7f4c388b6.csv',
    year: 2026,
  },
]


type ParsedRow = {
  date: string
  protein: number
  fat: number
  calories: number
  carbs: number
  ate: string
}

function parseCSV(content: string): ParsedRow[] {
  const result: ParsedRow[] = []
  let fields: string[] = []
  let field = ''
  let inQuote = false
  let isHeader = true

  for (let i = 0; i < content.length; i++) {
    const ch = content[i]

    if (inQuote) {
      if (ch === '"' && content[i + 1] === '"') {
        field += '"'; i++
      } else if (ch === '"') {
        inQuote = false
      } else {
        field += ch
      }
    } else {
      if (ch === '"') {
        inQuote = true
      } else if (ch === ',') {
        fields.push(field); field = ''
      } else if (ch === '\n' || (ch === '\r' && content[i + 1] === '\n')) {
        if (ch === '\r') i++
        fields.push(field); field = ''

        if (isHeader) { isHeader = false; fields = []; continue }

        const dateRaw = fields[0]?.trim()
        if (dateRaw && /^\d{2}\.\d{2}/.test(dateRaw)) {
          result.push({
            date: dateRaw,
            protein:  parseFloat(fields[1]) || 0,
            fat:      parseFloat(fields[2]) || 0,
            calories: parseFloat(fields[3]) || 0,
            carbs:    parseFloat(fields[4]) || 0,
            ate:      fields[5] ?? '',
          })
        }
        fields = []
      } else {
        field += ch
      }
    }
  }

  // last row if no trailing newline
  if (fields.length > 0 || field) {
    fields.push(field)
    const dateRaw = fields[0]?.trim()
    if (!isHeader && dateRaw && /^\d{2}\.\d{2}/.test(dateRaw)) {
      result.push({
        date: dateRaw,
        protein:  parseFloat(fields[1]) || 0,
        fat:      parseFloat(fields[2]) || 0,
        calories: parseFloat(fields[3]) || 0,
        carbs:    parseFloat(fields[4]) || 0,
        ate:      fields[5] ?? '',
      })
    }
  }

  return result
}

function toISODate(d: string, year: number): string {
  const [day, month] = d.trim().split('.')
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

export async function importNotionJournal(fileKey: string): Promise<{ imported: number; skipped: number }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const file = CSV_FILES.find(f => f.key === fileKey)
  if (!file) throw new Error('Файл не знайдено')

  const content = fs.readFileSync(file.path, 'utf-8')
  const rows = parseCSV(content)

  const validRows = rows.filter(r => r.calories > 0)

  // Check which dates already have import entries so we don't duplicate
  const dates = validRows.map(r => toISODate(r.date, file.year))
  const { data: existing } = await supabase
    .from('food_entries')
    .select('date')
    .eq('user_id', user.id)
    .in('date', dates)
    .is('dish_id', null)

  const existingDates = new Set((existing ?? []).map(e => e.date))
  const toInsert = validRows.filter(r => !existingDates.has(toISODate(r.date, file.year)))

  if (toInsert.length === 0) {
    return { imported: 0, skipped: validRows.length }
  }

  const entries = toInsert.map(r => ({
    user_id:    user.id,
    date:       toISODate(r.date, file.year),
    dish_id:    null,
    entry_name: 'Щоденник харчування',
    grams:      100,
    calories:   r.calories,
    protein:    r.protein,
    fat:        r.fat,
    carbs:      r.carbs,
    note:       r.ate.trim() || null,
  }))

  const { error } = await supabase.from('food_entries').insert(entries)
  if (error) throw new Error(error.message)

  return { imported: toInsert.length, skipped: existingDates.size }
}
