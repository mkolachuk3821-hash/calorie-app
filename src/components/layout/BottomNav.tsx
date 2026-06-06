'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, UtensilsCrossed, BarChart2, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'
import { translations, type Lang } from '@/lib/i18n'

const tabDefs = [
  { href: '/diary', icon: BookOpen, langKey: 'diary' as const },
  { href: '/dishes', icon: UtensilsCrossed, langKey: 'dishes' as const },
  { href: '/stats', icon: BarChart2, langKey: 'stats' as const },
  { href: '/settings', icon: Settings, langKey: 'settings' as const },
]

export function BottomNav() {
  const pathname = usePathname()
  const [lang, setLang] = useState<Lang>('uk')

  useEffect(() => {
    const saved = localStorage.getItem('lang') as Lang | null
    if (saved === 'ru' || saved === 'uk') setLang(saved)

    function onLangChange(e: Event) {
      const next = (e as CustomEvent<Lang>).detail
      if (next === 'ru' || next === 'uk') setLang(next)
    }

    window.addEventListener('langchange', onLangChange)
    return () => window.removeEventListener('langchange', onLangChange)
  }, [])

  const t = translations[lang]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background">
      <div className="mx-auto flex max-w-md">
        {tabDefs.map(({ href, icon: Icon, langKey }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-1 flex-col items-center gap-1 py-3 text-xs transition-colors',
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
              <span>{t.nav[langKey]}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
