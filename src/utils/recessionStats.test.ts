import { describe, it, expect } from 'vitest'
import { AllEconomicData, DataPoint, EconomicSeries, SeriesId } from '../types'
import { RECESSIONS } from './recessions'
import { calcStats, calcOverlayData, closestValue } from './recessionStats'

// ─── Test helpers ─────────────────────────────────────────────────────────────

function series(id: SeriesId, data: DataPoint[]): EconomicSeries {
  return { id, name: '', unit: '', description: '', data }
}

function pt(dateStr: string, value: number): DataPoint {
  return { date: new Date(dateStr), value }
}

function makeMockData(overrides: Partial<AllEconomicData> = {}): AllEconomicData {
  return {
    gdp: series('GDP', []),
    unemployment: series('UNRATE', []),
    cpi: series('CPIAUCSL', []),
    homePrices: series('MSPUS', []),
    fedFunds: series('FEDFUNDS', []),
    nationalDebt: series('GFDEBTN', []),
    derived: { inflationYoY: [], gdpGrowth: [], debtToGdp: [], realHomePrices: [] },
    ...overrides,
  }
}

// ─── closestValue ─────────────────────────────────────────────────────────────

describe('closestValue', () => {
  it('returns undefined for empty array', () => {
    expect(closestValue([], new Date('2020-01-01'))).toBeUndefined()
  })

  it('returns exact match when present', () => {
    const data = [pt('2020-01-01', 5), pt('2020-02-01', 10)]
    expect(closestValue(data, new Date('2020-01-01'))).toBe(5)
    expect(closestValue(data, new Date('2020-02-01'))).toBe(10)
  })

  it('returns nearest point when no exact match', () => {
    const data = [pt('2020-01-01', 5), pt('2020-03-01', 15)]
    // Jan 15 is 14 days from Jan 1 and 45 days from Mar 1 → Jan 1 wins
    expect(closestValue(data, new Date('2020-01-15'))).toBe(5)
    // Feb 15 is 45 days from Jan 1 and 15 days from Mar 1 → Mar 1 wins
    expect(closestValue(data, new Date('2020-02-15'))).toBe(15)
  })

  it('works with a single data point', () => {
    const data = [pt('2020-06-01', 42)]
    expect(closestValue(data, new Date('2000-01-01'))).toBe(42)
  })
})

// ─── calcStats ────────────────────────────────────────────────────────────────

describe('calcStats', () => {
  it('returns one entry per post-1970 recession', () => {
    const stats = calcStats(makeMockData())
    const expected = RECESSIONS.filter((r) => r.start.getFullYear() >= 1970).length
    expect(stats).toHaveLength(expected)
  })

  it('2020: duration is 2 months', () => {
    const stats = calcStats(makeMockData())
    const r = stats.find((s) => s.label === '2020')!
    expect(r.durationMonths).toBe(2)
  })

  it('2020: peak unemployment reflects COVID spike', () => {
    const data = makeMockData({
      unemployment: series('UNRATE', [
        pt('2020-01-01', 3.5),
        pt('2020-03-01', 4.4),
        pt('2020-04-01', 14.7), // peak during recession
        pt('2020-07-01', 10.2),
        pt('2020-10-01', 7.9), // outside window (> end + 6mo)
      ]),
    })
    const r = calcStats(data).find((s) => s.label === '2020')!
    expect(r.peakUnemployment).toBeCloseTo(14.7, 1)
  })

  it('2020: GDP decline is significant (> 5%)', () => {
    const data = makeMockData({
      gdp: series('GDP', [
        pt('2019-10-01', 21750),
        pt('2020-01-01', 21750), // pre-recession peak (closest to Feb 2020 start)
        pt('2020-04-01', 19520), // trough during recession
        pt('2020-07-01', 21170),
        pt('2020-10-01', 21830), // exceeds pre-peak → recovery
      ]),
    })
    const r = calcStats(data).find((s) => s.label === '2020')!
    expect(r.gdpDeclinePct).toBeGreaterThan(5)
  })

  it('2020: recovery is detected after GDP surpasses pre-recession peak', () => {
    const data = makeMockData({
      gdp: series('GDP', [
        pt('2020-01-01', 21750),
        pt('2020-04-01', 19520),
        pt('2020-07-01', 21170),
        pt('2020-10-01', 21830), // > 21750 → recovery here
      ]),
    })
    const r = calcStats(data).find((s) => s.label === '2020')!
    expect(r.recoveryMonths).not.toBeNull()
    // Recovery point is 2020-10-01, start is 2020-02-01 → ~8 months
    expect(r.recoveryMonths!).toBeGreaterThan(0)
  })

  it('2020: recoveryMonths is null when GDP never recovers', () => {
    const data = makeMockData({
      gdp: series('GDP', [
        pt('2020-01-01', 21750),
        pt('2020-04-01', 19520),
        // no point ever surpasses 21750 again
        pt('2020-07-01', 21000),
      ]),
    })
    const r = calcStats(data).find((s) => s.label === '2020')!
    expect(r.recoveryMonths).toBeNull()
  })

  it('2008–09: fed rate falls from start to end', () => {
    const data = makeMockData({
      fedFunds: series('FEDFUNDS', [
        pt('2007-12-01', 4.24),
        pt('2009-06-01', 0.18),
      ]),
    })
    const r = calcStats(data).find((s) => s.label === '2008–09')!
    expect(r.fedRateStart).toBeGreaterThan(r.fedRateEnd)
    expect(r.fedRateStart).toBeCloseTo(4.24, 1)
    expect(r.fedRateEnd).toBeCloseTo(0.18, 1)
  })

  it('handles empty series without crashing', () => {
    const stats = calcStats(makeMockData())
    // All fields should be numbers / null — no exceptions
    for (const s of stats) {
      expect(typeof s.durationMonths).toBe('number')
      expect(typeof s.peakUnemployment).toBe('number')
      expect(typeof s.gdpDeclinePct).toBe('number')
      expect(s.recoveryMonths === null || typeof s.recoveryMonths === 'number').toBe(true)
      expect(typeof s.fedRateStart).toBe('number')
      expect(typeof s.fedRateEnd).toBe('number')
    }
  })
})

// ─── calcOverlayData ──────────────────────────────────────────────────────────

describe('calcOverlayData', () => {
  // Build quarterly GDP that brackets the 2020 recession
  // 2020-02-01 start → closest point at or before is 2020-01-01
  const gdp2020 = [
    pt('2019-04-01', 21000),
    pt('2019-07-01', 21200),
    pt('2019-10-01', 21500),
    pt('2020-01-01', 21750), // baseValue for 2020 recession (q=0)
    pt('2020-04-01', 19520),
    pt('2020-07-01', 21100),
    pt('2020-10-01', 21800),
    pt('2021-01-01', 22100),
    pt('2021-04-01', 22400),
    pt('2021-07-01', 22700),
    pt('2021-10-01', 23000),
    pt('2022-01-01', 23400),
    pt('2022-04-01', 23500),
    pt('2022-07-01', 23600),
    pt('2022-10-01', 23800),
    pt('2023-01-01', 24000),
    pt('2023-04-01', 24200),
    pt('2023-07-01', 24400),
    pt('2023-10-01', 24600),
  ]

  it('returns rows for quarters -2 through +16 (19 rows total)', () => {
    const rows = calcOverlayData(makeMockData())
    expect(rows).toHaveLength(19)
    expect(rows[0].quarter).toBe(-2)
    expect(rows[rows.length - 1].quarter).toBe(16)
  })

  it('quarter 0 is indexed to 100 for the 2020 recession', () => {
    const data = makeMockData({ gdp: series('GDP', gdp2020) })
    const rows = calcOverlayData(data)
    const q0 = rows.find((r) => r.quarter === 0)!
    expect(q0['2020']).toBeCloseTo(100, 5)
  })

  it('pre-quarters (-2, -1) are present and non-zero for 2020', () => {
    const data = makeMockData({ gdp: series('GDP', gdp2020) })
    const rows = calcOverlayData(data)
    const qMinus2 = rows.find((r) => r.quarter === -2)!
    const qMinus1 = rows.find((r) => r.quarter === -1)!
    expect(qMinus2['2020']).toBeGreaterThan(0)
    expect(qMinus1['2020']).toBeGreaterThan(0)
  })

  it('post-quarters reflect GDP changes relative to base for 2020', () => {
    const data = makeMockData({ gdp: series('GDP', gdp2020) })
    const rows = calcOverlayData(data)
    // Quarter +1 (2020-04-01, value 19520) should be below 100
    const q1 = rows.find((r) => r.quarter === 1)!
    expect(q1['2020']!).toBeLessThan(100)
  })

  it('does not crash when GDP data is empty (recession skipped gracefully)', () => {
    const rows = calcOverlayData(makeMockData())
    // All recession labels should be absent (no data → skipped), but no error
    expect(rows).toHaveLength(19)
    const q0 = rows.find((r) => r.quarter === 0)!
    expect(q0['2020']).toBeUndefined()
  })
})
