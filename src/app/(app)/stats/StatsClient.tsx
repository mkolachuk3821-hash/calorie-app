'use client'

import { useState, useTransition } from 'react'
import { getStatsData, type StatPoint } from '@/lib/actions/stats'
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

const METRICS: { value: Metric; label: string; color: string; unit: string }[] = [
  { value: 'calories', label: 'Калорії', color: '#f97316', unit: 'ккал' },
  { value: 'protein',  label: 'Білки',   color: '#60a5fa', unit: 'г' },
  { value: 'fat',      label: 'Жири',    color: '#facc15', unit: 'г' },
  { value: 'carbs',    label: 'Вуглев',  color: '#4ade80', unit: 'г' },
]

function fmtDate(iso: string, days: number) {
  const d = new Date(iso + 'T12:00:00')
  if (days <= 14) return d.toLocaleDateString('uk', { day: 'numeric', month: 'short' })
  return d.toLocaleDateString('uk', { day: 'numeric', month: 'short' })
}

type Props = { initialData: StatPoint[]; initialPeriod: Period }

export function StatsClient({ initialData, initialPeriod }: Props) {
  const [period, setPeriod] = useState<Period>(initialPeriod)
  const [metric, setMetric] = useState<Metric>('calories')
  const [data, setData] = useState(initialData)
  const [, startTransition] = useTransition()

  const activeMetric = METRICS.find(m => m.value === metric)!

  function changePeriod(p: Period) {
    setPeriod(p)
    startTransition(async () => {
      const d = await getStatsData(p)
      setData(d)
    })
  }

  const avg = data.length
    ? Math.round(data.reduce((s, d) => s + d[metric], 0) / data.filter(d => d[metric] > 0).length * 10) / 10 || 0
    : 0
  const max = data.length ? Math.max(...data.map(d => d[metric])) : 0
  const nonZero = data.filter(d => d[metric] > 0).length

  const chartData = data.map(d => ({
    ...d,
    label: fmtDate(d.date, period),
  }))

  const tickInterval = period <= 14 ? 1 : period <= 30 ? 3 : 9

  return (
    <div className="space-y-4">
      {/* Переключатель периода */}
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

      {/* Карточка графика */}
      <div className="rounded-xl border bg-card p-4 space-y-4">
        {/* Переключатель метрики */}
        <div className="flex gap-2 flex-wrap">
          {METRICS.map(m => (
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
              {m.label}
            </button>
          ))}
        </div>

        {/* Мини-стата */}
        <div className="flex gap-4 text-sm">
          <div>
            <p className="text-muted-foreground text-xs">Середнє</p>
            <p className="font-semibold">{avg} <span className="text-xs font-normal text-muted-foreground">{activeMetric.unit}</span></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Макс</p>
            <p className="font-semibold">{max} <span className="text-xs font-normal text-muted-foreground">{activeMetric.unit}</span></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs">Днів з даними</p>
            <p className="font-semibold">{nonZero}</p>
          </div>
        </div>

        {/* График */}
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
                formatter={(val) => [`${val ?? 0} ${activeMetric.unit}`, activeMetric.label]}
                labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: 2 }}
              />
              <Line
                type="monotoneX"
                dataKey={metric}
                stroke={activeMetric.color}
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
