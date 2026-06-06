'use client'

import { useState, useEffect } from 'react'
import { translations, type Lang } from '@/lib/i18n'

type TitleKey = keyof typeof translations['uk']['pageTitle']

export function PageTitle({ page }: { page: TitleKey }) {
  const [lang, setLang] = useState<Lang>('uk')

  useEffect(() => {
    const saved = localStorage.getItem('lang') as Lang | null
    if (saved === 'uk' || saved === 'ru') setLang(saved)

    function onLangChange(e: Event) {
      const next = (e as CustomEvent<Lang>).detail
      if (next === 'uk' || next === 'ru') setLang(next)
    }

    window.addEventListener('langchange', onLangChange)
    return () => window.removeEventListener('langchange', onLangChange)
  }, [])

  return (
    <h1 className="text-xl font-bold mb-4">
      {translations[lang].pageTitle[page]}
    </h1>
  )
}
