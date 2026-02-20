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

interface Props {
  inflation: DataPoint[]
  fedFunds: DataPoint[]
  showEvents?: boolean
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}%
        </div>
      ))}
    </div>
  )
}

export function InflationChart({ inflation, fedFunds, showEvents = false }: Props) {
  const chartData = useMemo(() => {
    const inflMap = new Map(inflation.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    const fedMap = new Map(fedFunds.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    const allKeys = new Set([...inflMap.keys(), ...fedMap.keys()])
    return [...allKeys]
      .sort()
      .filter((k) => k >= '1960-01')
      .map((k) => ({
        date: k.slice(0, 7),
        inflation: inflMap.get(k) ?? null,
        fedRate: fedMap.get(k) ?? null,
      }))
  }, [inflation, fedFunds])

  return (
    <ChartCard
      title="Inflation vs Federal Funds Rate"
      subtitle="Year-over-year CPI inflation (red) vs Fed Funds Rate (blue) · How the Fed fights inflation"
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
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
            tickFormatter={(v: number) => `${v.toFixed(0)}%`}
            width={40}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v.toFixed(0)}%`}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: 8 }}
            formatter={(value) => <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>{value}</span>}
          />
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
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="inflation"
            name="CPI Inflation YoY"
            stroke="#ef4444"
            strokeWidth={1.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="fedRate"
            name="Fed Funds Rate"
            stroke="#3b82f6"
            strokeWidth={1.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
