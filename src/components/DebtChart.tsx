import { useMemo } from 'react'
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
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
  nationalDebt: DataPoint[]
  debtToGdp: DataPoint[]
  showEvents?: boolean
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

const MILESTONES = [
  { date: '2008-10', label: 'Financial Crisis' },
  { date: '2020-03', label: 'COVID Stimulus' },
]

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((entry) => {
        if (entry.name === 'National Debt') {
          return (
            <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
              {entry.name}: {typeof entry.value === 'number' ? formatLargeNumber(entry.value * 1_000_000, '$') : '—'}
            </div>
          )
        }
        return (
          <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
            {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : '—'}%
          </div>
        )
      })}
    </div>
  )
}

export function DebtChart({ nationalDebt, debtToGdp, showEvents = false }: Props) {
  const chartData = useMemo(() => {
    const debtToGdpMap = new Map(debtToGdp.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    return nationalDebt.map((p) => {
      const key = p.date.toISOString().slice(0, 7)
      return {
        date: key,
        debt: p.value,
        debtToGdp: debtToGdpMap.get(key) ?? null,
      }
    })
  }, [nationalDebt, debtToGdp])

  return (
    <ChartCard
      title="National Debt"
      subtitle="Total federal debt (amber area) vs Debt-as-% of GDP (white line)"
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ top: 10, right: 55, bottom: 0, left: 10 }}>
          <defs>
            <linearGradient id="debtGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            interval={Math.floor(chartData.length / 8)}
          />
          <YAxis
            yAxisId="left"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatLargeNumber(v * 1_000_000, '$')}
            width={65}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v.toFixed(0)}%`}
            width={45}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: 8 }}
            formatter={(value) => <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>{value}</span>}
          />
          {MILESTONES.map((m) => (
            <ReferenceLine
              key={m.label}
              yAxisId="left"
              x={m.date}
              stroke="rgba(239,68,68,0.4)"
              strokeDasharray="4 3"
              label={{ value: m.label, fill: '#ef4444', fontSize: 9, position: 'insideTopRight' }}
            />
          ))}
          {showEvents &&
            HISTORICAL_EVENTS.map((event) => {
              const chartKeys = chartData.map((d) => d.date)
              const x = findEventChartKey(event, chartKeys, 'month')
              if (!x) return null
              return (
                <ReferenceLine
                  key={event.id}
                  yAxisId="left"
                  x={x}
                  stroke="rgba(245,158,11,0.4)"
                  strokeDasharray="3 5"
                  label={(props: { viewBox?: { x?: number; y?: number; height?: number } }) => (
                    <EventMarkerLabel viewBox={props.viewBox} event={event} />
                  )}
                />
              )
            })}
          <Area
            yAxisId="left"
            type="monotone"
            dataKey="debt"
            name="National Debt"
            stroke="#f59e0b"
            strokeWidth={1.5}
            fill="url(#debtGradient)"
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="debtToGdp"
            name="Debt/GDP %"
            stroke="rgba(255,255,255,0.7)"
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="5 3"
            connectNulls={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
