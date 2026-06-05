'use client'

import { useState } from 'react'
import { importNotionJournal } from '@/lib/actions/import-notion'
import { IMPORT_FILES } from '@/lib/import-files'
import { Button } from '@/components/ui/button'
import { FileSpreadsheet, CheckCircle2, Loader2 } from 'lucide-react'

const FILES = IMPORT_FILES

type Status = 'idle' | 'loading' | 'done' | 'error'

export default function ImportPage() {
  const [statuses, setStatuses] = useState<Record<string, Status>>({})
  const [results, setResults] = useState<Record<string, { imported: number; skipped: number }>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function handleImport(key: string) {
    setStatuses(s => ({ ...s, [key]: 'loading' }))
    try {
      const res = await importNotionJournal(key)
      setResults(r => ({ ...r, [key]: res }))
      setStatuses(s => ({ ...s, [key]: 'done' }))
    } catch (e) {
      setErrors(err => ({ ...err, [key]: e instanceof Error ? e.message : 'Помилка' }))
      setStatuses(s => ({ ...s, [key]: 'error' }))
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Імпорт з Notion</h1>
      <p className="text-sm text-muted-foreground">Вже імпортовані дні пропускаються автоматично.</p>

      {FILES.map(file => {
        const status = statuses[file.key] ?? 'idle'
        const result = results[file.key]
        const error = errors[file.key]

        return (
          <div key={file.key} className="rounded-xl border bg-card p-4 flex items-center gap-4">
            <FileSpreadsheet size={32} strokeWidth={1.2} className="text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium">{file.label}</p>
              {status === 'done' && result && (
                <p className="text-sm text-green-600">
                  {result.imported > 0
                    ? `✓ Додано ${result.imported} днів${result.skipped > 0 ? `, ${result.skipped} вже були` : ''}`
                    : 'Всі дні вже імпортовані'}
                </p>
              )}
              {status === 'error' && (
                <p className="text-sm text-destructive">{error}</p>
              )}
            </div>
            <Button
              size="sm"
              variant={status === 'done' ? 'outline' : 'default'}
              disabled={status === 'loading'}
              onClick={() => handleImport(file.key)}
            >
              {status === 'loading' && <Loader2 size={14} className="mr-1.5 animate-spin" />}
              {status === 'done' ? 'Повторити' : 'Імпортувати'}
            </Button>
          </div>
        )
      })}

      <Button variant="ghost" className="w-full" onClick={() => window.location.href = '/diary'}>
        Відкрити Дневник →
      </Button>
    </div>
  )
}
