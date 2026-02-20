import { describe, it, expect } from 'vitest'
import { DataPoint } from '../types'
import {
  valueForYear,
  earliestYear,
  monthlyPayment,
  calcPurchasingPower,
  calcHousing,
  calcThenNow,
  PersonalInputs,
} from './personalCalc'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function pt(dateStr: string, value: number): DataPoint {
  return { date: new Date(dateStr), value }
}

/** Minimal monthly CPI series spanning the given years */
function cpiSeries(startYear: number, endYear: number, baseValue = 100): DataPoint[] {
  const pts: DataPoint[] = []
  for (let y = startYear; y <= endYear; y++) {
    // 3% annual inflation applied month-by-month
    const yearOffset = y - startYear
    pts.push(pt(`${y}-01-01`, baseValue * Math.pow(1.03, yearOffset)))
  }
  return pts
}

const BASE_INPUTS: PersonalInputs = {
  startYear: 2000,
  startingSalary: 50_000,
  currentSalary: 80_000,
  homePurchaseYear: null,
  homePurchasePrice: null,
}

// ─── valueForYear ─────────────────────────────────────────────────────────────

describe('valueForYear', () => {
  it('returns undefined for empty data', () => {
    expect(valueForYear([], 2020)).toBeUndefined()
  })

  it('returns exact January value when present', () => {
    const data = [pt('2010-01-01', 200), pt('2015-01-01', 250)]
    expect(valueForYear(data, 2010)).toBe(200)
    expect(valueForYear(data, 2015)).toBe(250)
  })

  it('returns closest point when no exact January match', () => {
    // Only March data — should still resolve to 2010 value
    const data = [pt('2010-03-01', 202), pt('2011-03-01', 208)]
    expect(valueForYear(data, 2010)).toBe(202)
  })

  it('returns single-element array value regardless of year', () => {
    const data = [pt('1990-01-01', 55)]
    expect(valueForYear(data, 2024)).toBe(55)
  })
})

// ─── earliestYear ─────────────────────────────────────────────────────────────

describe('earliestYear', () => {
  it('returns 1948 for empty array', () => {
    expect(earliestYear([])).toBe(1948)
  })

  it('returns the year of the first data point', () => {
    const data = [pt('1963-06-01', 30), pt('1970-06-01', 38)]
    expect(earliestYear(data)).toBe(1963)
  })
})

// ─── monthlyPayment ───────────────────────────────────────────────────────────

describe('monthlyPayment', () => {
  it('returns principal/360 for 0% rate', () => {
    const p = 360_000
    expect(monthlyPayment(p, 0)).toBeCloseTo(p / 360, 2)
  })

  it('calculates a known 30-yr fixed payment correctly', () => {
    // $300k at 6% → standard formula gives ~$1,798.65/mo
    const payment = monthlyPayment(300_000, 6)
    expect(payment).toBeCloseTo(1798.65, 0)
  })

  it('higher rate produces higher payment on same principal', () => {
    expect(monthlyPayment(250_000, 7)).toBeGreaterThan(monthlyPayment(250_000, 4))
  })

  it('larger principal produces proportionally larger payment', () => {
    const p1 = monthlyPayment(100_000, 5)
    const p2 = monthlyPayment(200_000, 5)
    expect(p2).toBeCloseTo(p1 * 2, 1)
  })
})

// ─── calcPurchasingPower ──────────────────────────────────────────────────────

describe('calcPurchasingPower', () => {
  it('returns dataAvailable=false when startYear is before earliest CPI data', () => {
    const cpi = [pt('1960-01-01', 100), pt('1970-01-01', 116)]
    const result = calcPurchasingPower({ ...BASE_INPUTS, startYear: 1950 }, cpi)
    expect(result.dataAvailable).toBe(false)
    expect(result.chartData).toHaveLength(0)
  })

  it('reports correct break-even raise for 2× CPI growth', () => {
    // CPI doubles from startYear to now → 100% raise needed
    const cpi = [pt('2000-01-01', 100), pt('2010-01-01', 200)]
    const result = calcPurchasingPower({ ...BASE_INPUTS, startYear: 2000 }, cpi)
    expect(result.breakEvenRaisePct).toBeCloseTo(100, 1)
  })

  it('reports startingInTodayDollars correctly for 2× CPI', () => {
    const cpi = [pt('2000-01-01', 100), pt('2010-01-01', 200)]
    const result = calcPurchasingPower(
      { ...BASE_INPUTS, startYear: 2000, startingSalary: 50_000 },
      cpi,
    )
    expect(result.startingInTodayDollars).toBeCloseTo(100_000, -2)
  })

  it('detects "ahead" when salary grew faster than inflation', () => {
    // 3% annual CPI over 10 years ≈ 34.4% cumulative
    const cpi = cpiSeries(2000, 2010)
    const result = calcPurchasingPower(
      { ...BASE_INPUTS, startYear: 2000, startingSalary: 50_000, currentSalary: 80_000 },
      cpi,
    )
    // 80k/50k = 60% growth vs ~34% inflation → ahead
    expect(result.aheadOrBehind).toBe('ahead')
    expect(result.delta).toBeGreaterThan(0)
  })

  it('detects "behind" when salary grew slower than inflation', () => {
    const cpi = cpiSeries(2000, 2010) // ~34% cumulative
    const result = calcPurchasingPower(
      { ...BASE_INPUTS, startYear: 2000, startingSalary: 50_000, currentSalary: 55_000 },
      cpi,
    )
    // 55k/50k = 10% growth vs ~34% inflation → behind
    expect(result.aheadOrBehind).toBe('behind')
    expect(result.delta).toBeLessThan(0)
  })

  it('salary growth equals inflation → "even"', () => {
    const cpi = [pt('2000-01-01', 100), pt('2010-01-01', 120)]
    const result = calcPurchasingPower(
      { ...BASE_INPUTS, startYear: 2000, startingSalary: 50_000, currentSalary: 60_000 },
      cpi,
    )
    // Both grew exactly 20%
    expect(result.aheadOrBehind).toBe('even')
  })

  it('chart data starts at startYear and ends at or near current year', () => {
    const cpi = cpiSeries(2010, new Date().getFullYear())
    const result = calcPurchasingPower({ ...BASE_INPUTS, startYear: 2010 }, cpi)
    expect(result.chartData[0]?.year).toBe('2010')
    expect(Number(result.chartData[result.chartData.length - 1]?.year)).toBeGreaterThanOrEqual(
      new Date().getFullYear() - 1,
    )
  })

  it('purchasing power line is non-increasing when CPI only rises', () => {
    const cpi = cpiSeries(2000, 2020)
    const result = calcPurchasingPower({ ...BASE_INPUTS, startYear: 2000 }, cpi)
    for (let i = 1; i < result.chartData.length; i++) {
      expect(result.chartData[i]!.realValue).toBeLessThanOrEqual(result.chartData[i - 1]!.realValue)
    }
  })
})

// ─── calcHousing ──────────────────────────────────────────────────────────────

describe('calcHousing', () => {
  const homePrices = [
    pt('2000-01-01', 150_000),
    pt('2005-01-01', 200_000),
    pt('2010-01-01', 180_000),
    pt('2020-01-01', 300_000),
  ]
  const fedFunds = [
    pt('2000-01-01', 6.5),
    pt('2005-01-01', 3.0),
    pt('2020-01-01', 0.25),
  ]

  it('returns null when no home data provided', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: null, homePurchasePrice: null },
      homePrices,
      fedFunds,
    )
    expect(result).toBeNull()
  })

  it('returns dataAvailable=false when purchaseYear is before earliest home price data', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 1980, homePurchasePrice: 120_000 },
      homePrices,
      fedFunds,
    )
    expect(result).not.toBeNull()
    expect(result!.dataAvailable).toBe(false)
  })

  it('estimated current value scales correctly with median price growth', () => {
    // Bought in 2000 for $200k; median went from $150k to $300k (2×)
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 2000, homePurchasePrice: 200_000 },
      homePrices,
      fedFunds,
    )
    expect(result!.dataAvailable).toBe(true)
    // $200k × (300k / 150k) = $400k
    expect(result!.estimatedCurrentValue).toBeCloseTo(400_000, -2)
  })

  it('mortgage rate at purchase year is fedFunds + 2.5%', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 2000, homePurchasePrice: 200_000 },
      homePrices,
      fedFunds,
    )
    // Fed rate in 2000 was 6.5 → mortgage rate = 9.0
    expect(result!.purchaseYearRate).toBeCloseTo(6.5 + 2.5, 1)
  })

  it('purchase monthly payment uses correct amortization', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 2000, homePurchasePrice: 200_000 },
      homePrices,
      fedFunds,
    )
    const expected = monthlyPayment(200_000, 6.5 + 2.5)
    expect(result!.purchaseMonthlyPayment).toBeCloseTo(expected, 0)
  })

  it('chart data starts at purchaseYear', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 2000, homePurchasePrice: 200_000 },
      homePrices,
      fedFunds,
    )
    expect(result!.chartData[0]?.year).toBe('2000')
  })

  it('chart values are positive throughout', () => {
    const result = calcHousing(
      { ...BASE_INPUTS, homePurchaseYear: 2000, homePurchasePrice: 100_000 },
      homePrices,
      fedFunds,
    )
    for (const row of result!.chartData) {
      expect(row.estimatedValue).toBeGreaterThan(0)
    }
  })
})

// ─── calcThenNow ─────────────────────────────────────────────────────────────

describe('calcThenNow', () => {
  const gdp = [pt('2000-01-01', 10_000), pt('2024-01-01', 28_000)]
  const unemployment = [pt('2000-01-01', 4.0), pt('2024-01-01', 3.7)]
  const inflationYoY = [pt('2000-01-01', 3.4), pt('2024-01-01', 3.1)]
  const homePrices = [pt('2000-01-01', 150_000), pt('2024-01-01', 420_000)]
  const nationalDebt = [pt('2000-01-01', 5_700_000), pt('2024-01-01', 34_000_000)]
  const fedFunds = [pt('2000-01-01', 6.5), pt('2024-01-01', 5.3)]

  it('returns exactly 6 items', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    expect(items).toHaveLength(6)
  })

  it('covers all expected labels', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const labels = items.map((i) => i.label)
    expect(labels).toContain('GDP')
    expect(labels).toContain('Unemployment')
    expect(labels).toContain('Inflation Rate')
    expect(labels).toContain('Median Home Price')
    expect(labels).toContain('National Debt')
    expect(labels).toContain('Fed Funds Rate')
  })

  it('GDP changePct is positive when GDP grew', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const gdpItem = items.find((i) => i.label === 'GDP')!
    expect(gdpItem.changePct).toBeGreaterThan(0)
  })

  it('GDP changePct is approximately correct (10k → 28k ≈ +180%)', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const gdpItem = items.find((i) => i.label === 'GDP')!
    expect(gdpItem.changePct).toBeCloseTo(180, 0)
  })

  it('Unemployment positiveIsGood is false (higher unemployment is bad)', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const item = items.find((i) => i.label === 'Unemployment')!
    expect(item.positiveIsGood).toBe(false)
  })

  it('GDP positiveIsGood is true (higher GDP is good)', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const item = items.find((i) => i.label === 'GDP')!
    expect(item.positiveIsGood).toBe(true)
  })

  it('thenValue and nowValue are formatted as non-empty strings', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    for (const item of items) {
      expect(item.thenValue.length).toBeGreaterThan(0)
      expect(item.nowValue.length).toBeGreaterThan(0)
    }
  })

  it('home price change reflects large growth (150k → 420k ≈ +180%)', () => {
    const items = calcThenNow(2000, gdp, unemployment, inflationYoY, homePrices, nationalDebt, fedFunds)
    const item = items.find((i) => i.label === 'Median Home Price')!
    expect(item.changePct).toBeCloseTo(180, 0)
  })
})
