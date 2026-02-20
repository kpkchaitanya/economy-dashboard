import { useMemo } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  TooltipProps,
} from 'recharts'
import { DataPoint } from '../types'
import { RECESSIONS } from '../utils/recessions'
import { HISTORICAL_EVENTS, findEventChartKey } from '../utils/historicalEvents'
import { ChartCard } from './ChartCard'
import { EventMarkerLabel } from './EventMarkerLabel'
import { formatLargeNumber } from '../utils/formatters'

interface Props {
  gdp: DataPoint[]
  showEvents?: boolean
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  const value = payload[0]?.value
  if (value === undefined) return null
  return (
    <div style={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 2 }}>{label}</div>
      <div style={{ color: '#3b82f6', fontSize: 13, fontWeight: 600 }}>
        GDP: {formatLargeNumber(value * 1_000_000_000, '$')}
      </div>
    </div>
  )
}

export function GDPChart({ gdp, showEvents = false }: Props) {
  const chartData = useMemo(
    () =>
      gdp.map((p) => ({
        date: p.date.getFullYear().toString(),
        value: p.value,
        timestamp: p.date.getTime(),
      })),
    [gdp]
  )

  const minTs = chartData[0]?.timestamp ?? 0
  const maxTs = chartData[chartData.length - 1]?.timestamp ?? 0

  return (
    <ChartCard
      title="Gross Domestic Product"
      subtitle="Quarterly GDP in billions of dollars · Shaded areas = NBER recessions"
      height={300}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 10 }}>
          <defs>
            <linearGradient id="gdpGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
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
            tick={TICK_STYLE}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatLargeNumber(v * 1_000_000_000, '$')}
            width={55}
          />
          <Tooltip content={<CustomTooltip />} />
          {RECESSIONS.map((r) => {
            const rStart = r.start.getTime()
            const rEnd = r.end.getTime()
            if (rEnd < minTs || rStart > maxTs) return null
            const startDate = chartData.find((d) => d.timestamp >= rStart)?.date
            const endDate = [...chartData].reverse().find((d) => d.timestamp <= rEnd)?.date
            if (!startDate || !endDate) return null
            return (
              <ReferenceArea
                key={r.label}
                x1={startDate}
                x2={endDate}
                fill="rgba(255,255,255,0.04)"
                stroke="none"
                label={{ value: r.label, fill: 'rgba(255,255,255,0.2)', fontSize: 9, position: 'insideTopLeft' }}
              />
            )
          })}
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.1)" />
          {showEvents &&
            HISTORICAL_EVENTS.map((event) => {
              const chartKeys = chartData.map((d) => d.date)
              const x = findEventChartKey(event, chartKeys, 'year')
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
          <Area
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            fill="url(#gdpGradient)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
