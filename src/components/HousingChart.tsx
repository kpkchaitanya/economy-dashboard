import { useMemo } from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  TooltipProps,
} from 'recharts'
import { DataPoint } from '../types'
import { HISTORICAL_EVENTS, findEventChartKey } from '../utils/historicalEvents'
import { ChartCard } from './ChartCard'
import { EventMarkerLabel } from './EventMarkerLabel'
import { formatLargeNumber } from '../utils/formatters'

interface Props {
  homePrices: DataPoint[]
  realHomePrices: DataPoint[]
  showEvents?: boolean
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

const ANNOTATIONS = [
  { date: '2006-Q2', label: '2006 Peak' },
  { date: '2012-Q1', label: '2012 Trough' },
  { date: '2020-Q3', label: '2020 Surge' },
]

function findClosestKey(keys: string[], target: string): string | undefined {
  return keys.reduce((best, k) => {
    if (!best) return k
    return Math.abs(k.localeCompare(target)) < Math.abs(best.localeCompare(target)) ? k : best
  }, undefined as string | undefined)
}

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
          {entry.name}: {typeof entry.value === 'number' ? formatLargeNumber(entry.value, '$') : '—'}
        </div>
      ))}
    </div>
  )
}

export function HousingChart({ homePrices, realHomePrices, showEvents = false }: Props) {
  const chartData = useMemo(() => {
    const realMap = new Map(realHomePrices.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    return homePrices.map((p) => {
      const key = p.date.toISOString().slice(0, 7)
      return {
        date: key,
        nominal: p.value,
        real: realMap.get(key) ?? null,
      }
    })
  }, [homePrices, realHomePrices])

  const allDates = chartData.map((d) => d.date)

  return (
    <ChartCard
      title="Housing Market"
      subtitle="Median home sale price: nominal (green) vs CPI-adjusted real price (teal)"
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            interval={Math.floor(chartData.length / 8)}
          />
          <YAxis
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatLargeNumber(v, '$')}
            width={65}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: 8 }}
            formatter={(value) => <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>{value}</span>}
          />
          {showEvents &&
            HISTORICAL_EVENTS.map((event) => {
              const x = findEventChartKey(event, allDates, 'month')
              if (!x) return null
              return (
                <ReferenceLine
                  key={event.id}
                  x={x}
                  stroke="rgba(245,158,11,0.4)"
                  strokeDasharray="3 5"
                  label={(props: { viewBox?: { x?: number; y?: number; height?: number } }) => (
                    <EventMarkerLabel viewBox={props.viewBox} event={event} />
                  )}
                />
              )
            })}
          {ANNOTATIONS.map((ann) => {
            const closest = findClosestKey(allDates, ann.date)
            if (!closest) return null
            return (
              <ReferenceLine
                key={ann.label}
                x={closest}
                stroke="rgba(245,158,11,0.4)"
                strokeDasharray="4 3"
                label={{ value: ann.label, fill: '#f59e0b', fontSize: 9, position: 'insideTopRight' }}
              />
            )
          })}
          <Line
            type="monotone"
            dataKey="nominal"
            name="Nominal Price"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="real"
            name="Real Price (2000 $)"
            stroke="#22d3ee"
            strokeWidth={2}
            dot={false}
            strokeDasharray="5 3"
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
