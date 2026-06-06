'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { translations, type Lang } from './i18n'

type Theme = 'light' | 'dark'

type AppContextValue = {
  theme: Theme
  toggleTheme: () => void
  lang: Lang
  toggleLang: () => void
  t: typeof translations['uk']
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const [lang, setLang] = useState<Lang>('uk')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as Theme) ?? 'light'
    const savedLang = (localStorage.getItem('lang') as Lang) ?? 'uk'
    setTheme(savedTheme)
    setLang(savedLang)
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme, mounted])

  useEffect(() => {
    if (!mounted) return
    localStorage.setItem('lang', lang)
  }, [lang, mounted])

  function toggleTheme() {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  function toggleLang() {
    setLang(prev => {
      const next = prev === 'uk' ? 'ru' : 'uk'
      localStorage.setItem('lang', next)
      window.dispatchEvent(new CustomEvent('langchange', { detail: next }))
      return next
    })
  }

  return (
    <AppContext.Provider value={{ theme, toggleTheme, lang, toggleLang, t: translations[lang] }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
