'use client'

import { useState, useTransition, useEffect } from 'react'
import { getStatsData, type StatPoint } from '@/lib/actions/stats'
import { translations, type Lang } from '@/lib/i18n'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

type Period = 7 | 14 | 30 | 90
type Metric = 'calories' | 'protein' | 'fat' | 'carbs'

const PERIODS: { value: Period; label: string }[] = [
  { value: 7,  label: '7д' },
  { value: 14, label: '14д' },
  { value: 30, label: '30д' },
  { value: 90, label: '90д' },
]

const METRIC_META: { value: Metric; color: string; unit: string }[] = [
  { value: 'calories', color: '#f97316', unit: 'ккал' },
  { value: 'protein',  color: '#60a5fa', unit: 'г' },
  { value: 'fat',      color: '#facc15', unit: 'г' },
  { value: 'carbs',    color: '#4ade80', unit: 'г' },
]

type Props = { initialData: StatPoint[]; initialPeriod: Period }

export function StatsClient({ initialData, initialPeriod }: Props) {
  const [period, setPeriod] = useState<Period>(initialPeriod)
  const [metric, setMetric] = useState<Metric>('calories')
  const [data, setData] = useState(initialData)
  const [lang, setLang] = useState<Lang>('uk')
  const [, startTransition] = useTransition()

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

  const t = translations[lang].stats
  const activeMetricMeta = METRIC_META.find(m => m.value === metric)!
  const activeLabel = t.metrics[metric]

  function fmtDate(iso: string) {
    const d = new Date(iso + 'T12:00:00')
    return d.toLocaleDateString(lang === 'uk' ? 'uk' : 'ru', { day: 'numeric', month: 'short' })
  }

  function changePeriod(p: Period) {
    setPeriod(p)
    startTransition(async () => {
      const d = await getStatsData(p)
      setData(d)
    })
  }

  const nonZeroData = data.filter(d => d[metric] > 0)
  const avg = nonZeroData.length
    ? Math.round(nonZeroData.reduce((s, d) => s + d[metric], 0) / nonZeroData.length * 10) / 10
    : 0
  const max = data.length ? Math.max(...data.map(d => d[metric])) : 0
  const nonZero = nonZeroData.length

  const chartData = data.map(d => ({
    ...d,
    label: fmtDate(d.date),
  }))

  const tickInterval = period <= 14 ? 1 : period <= 30 ? 3 : 9

  return (
    <div className="space-y-4">
      <div className="flex rounded-lg border p-1 gap-1">
        {PERIODS.map(p => (
          <button
            key={p.value}
            onClick={() => changePeriod(p.value)}
            className={`flex-1 rounded-md py-1.5 text-sm font-medium transition-colors ${
              period === p.value
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border bg-card p-4 space-y-4">
        <div className="flex gap-2 flex-wrap">
          {METRIC_META.map(m => (
            <button
              key={m.value}
              onClick={() => setMetric(m.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors border ${
                metric === m.value
                  ? 'border-transparent text-white'
                  : 'border-border text-muted-foreground hover:text-foreground'
              }`}
              style={metric === m.value ? { backgroundColor: m.color } : {}}
            >
              {t.metrics[m.value]}
            </button>
          ))}
        </div>

        <div className="flex gap-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">{t.avg}</p>
            <p className="font-semibold">{avg} <span className="text-xs font-normal text-muted-foreground">{activeMetricMeta.unit}</span></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">{t.max}</p>
            <p className="font-semibold">{max} <span className="text-xs font-normal text-muted-foreground">{activeMetricMeta.unit}</span></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">{t.daysWithData}</p>
            <p className="font-semibold">{nonZero}</p>
          </div>
        </div>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
                interval={tickInterval}
              />
              <YAxis
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: 12,
                }}
                formatter={(val) => [`${val ?? 0} ${activeMetricMeta.unit}`, activeLabel]}
                labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: 2 }}
              />
              <Line
                type="monotoneX"
                dataKey={metric}
                stroke={activeMetricMeta.color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
