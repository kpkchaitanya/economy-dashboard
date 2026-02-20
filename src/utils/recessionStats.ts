import { AllEconomicData } from '../types'
import { RECESSIONS } from './recessions'

export interface RecessionStats {
  label: string
  start: Date
  end: Date
  durationMonths: number
  peakUnemployment: number
  gdpDeclinePct: number
  recoveryMonths: number | null
  fedRateStart: number
  fedRateEnd: number
}

export type OverlayRow = { quarter: number } & Partial<Record<string, number>>

export function closestValue(
  data: { date: Date; value: number }[],
  target: Date,
): number | undefined {
  if (!data.length) return undefined
  return data.reduce((best, pt) =>
    Math.abs(pt.date.getTime() - target.getTime()) <
    Math.abs(best.date.getTime() - target.getTime())
      ? pt
      : best,
  ).value
}

export function calcStats(data: AllEconomicData): RecessionStats[] {
  return RECESSIONS.filter((r) => r.start.getFullYear() >= 1970).map((r) => {
    const { start, end, label } = r
    const MS_PER_MONTH = 30.44 * 24 * 60 * 60 * 1000

    // Duration
    const durationMonths = Math.round((end.getTime() - start.getTime()) / MS_PER_MONTH)

    // Peak unemployment (during recession + 6 months after)
    const unrateWindow = new Date(end.getTime() + 6 * MS_PER_MONTH)
    const unrateDuring = data.unemployment.data.filter(
      (p) => p.date >= start && p.date <= unrateWindow,
    )
    const peakUnemployment = unrateDuring.reduce((max, p) => Math.max(max, p.value), 0)

    // GDP: pre-recession peak (up to 4 quarters before start)
    const preWindowStart = new Date(start.getTime() - 4 * 91 * 24 * 60 * 60 * 1000)
    const gdpPre = data.gdp.data.filter((p) => p.date >= preWindowStart && p.date <= start)
    const gdpDuring = data.gdp.data.filter((p) => p.date >= start && p.date <= end)
    const gdpPeak = Math.max(
      ...gdpPre.map((p) => p.value),
      ...gdpDuring.slice(0, 1).map((p) => p.value),
    )
    const gdpTrough = gdpDuring.reduce(
      (min, p) => Math.min(min, p.value),
      gdpDuring[0]?.value ?? gdpPeak,
    )
    const gdpDeclinePct =
      gdpPeak > 0 && gdpTrough < gdpPeak ? ((gdpPeak - gdpTrough) / gdpPeak) * 100 : 0

    // Recovery: first GDP point after end that exceeds pre-recession peak
    const gdpAfter = data.gdp.data.filter((p) => p.date > end)
    const recoveryPt = gdpAfter.find((p) => p.value >= gdpPeak)
    const recoveryMonths = recoveryPt
      ? Math.round((recoveryPt.date.getTime() - start.getTime()) / MS_PER_MONTH)
      : null

    // Fed rate at start and end
    const fedRateStart = closestValue(data.fedFunds.data, start) ?? 0
    const fedRateEnd = closestValue(data.fedFunds.data, end) ?? 0

    return {
      label,
      start,
      end,
      durationMonths,
      peakUnemployment,
      gdpDeclinePct,
      recoveryMonths,
      fedRateStart,
      fedRateEnd,
    }
  })
}

export function calcOverlayData(data: AllEconomicData): OverlayRow[] {
  const PRE = 2 // quarters before recession start
  const POST = 16 // quarters after

  const rows: OverlayRow[] = []
  for (let q = -PRE; q <= POST; q++) rows.push({ quarter: q })

  RECESSIONS.filter((r) => r.start.getFullYear() >= 1970).forEach((r) => {
    // Find GDP index closest to (but not after) recession start
    const candidates = data.gdp.data.filter((p) => p.date <= r.start)
    if (!candidates.length) return
    const startIdx = data.gdp.data.indexOf(candidates[candidates.length - 1]!)
    const baseValue = data.gdp.data[startIdx]?.value
    if (!baseValue) return

    for (let offset = -PRE; offset <= POST; offset++) {
      const idx = startIdx + offset
      const pt = data.gdp.data[idx]
      const row = rows[offset + PRE]
      if (pt && row) {
        row[r.label] = (pt.value / baseValue) * 100
      }
    }
  })

  return rows
}
