import Papa from 'papaparse'
import { DataPoint, EconomicSeries, DerivedMetrics, AllEconomicData } from '../types'

const gdpUrl = '/data/GDP.csv'
const unrateUrl = '/data/UNRATE.csv'
const cpiUrl = '/data/CPIAUCSL.csv'
const mspusUrl = '/data/MSPUS.csv'
const fedfundsUrl = '/data/FEDFUNDS.csv'
const gfdebtnUrl = '/data/GFDEBTN.csv'

interface RawCSVRow {
  observation_date: string
  [key: string]: string
}

async function loadCSV(url: string): Promise<DataPoint[]> {
  const response = await fetch(url)
  const text = await response.text()

  return new Promise((resolve, reject) => {
    Papa.parse<RawCSVRow>(text, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const points: DataPoint[] = []
        for (const row of results.data) {
          const dateStr = row['observation_date']
          const valueKey = Object.keys(row).find((k) => k !== 'observation_date')
          if (!dateStr || !valueKey) continue
          const rawVal = row[valueKey]
          if (rawVal === '.' || rawVal === '' || rawVal === undefined) continue
          const value = parseFloat(rawVal)
          if (isNaN(value)) continue
          const date = new Date(dateStr + 'T00:00:00')
          if (isNaN(date.getTime())) continue
          points.push({ date, value })
        }
        resolve(points)
      },
      error: reject,
    })
  })
}

function calcYoYInflation(cpi: DataPoint[]): DataPoint[] {
  const result: DataPoint[] = []
  for (let i = 12; i < cpi.length; i++) {
    const current = cpi[i]
    const prev = cpi[i - 12]
    if (current && prev && prev.value !== 0) {
      result.push({
        date: current.date,
        value: ((current.value - prev.value) / prev.value) * 100,
      })
    }
  }
  return result
}

function calcGDPGrowth(gdp: DataPoint[]): DataPoint[] {
  const result: DataPoint[] = []
  // Quarter-over-quarter annualized: ((Q_t / Q_{t-1})^4 - 1) * 100
  for (let i = 1; i < gdp.length; i++) {
    const current = gdp[i]
    const prev = gdp[i - 1]
    if (current && prev && prev.value !== 0) {
      const qoqAnnualized = (Math.pow(current.value / prev.value, 4) - 1) * 100
      result.push({ date: current.date, value: qoqAnnualized })
    }
  }
  return result
}

function calcDebtToGDP(debt: DataPoint[], gdp: DataPoint[]): DataPoint[] {
  // Debt is in millions USD, GDP is in billions USD
  // Align by nearest quarter
  const gdpMap = new Map<string, number>()
  for (const pt of gdp) {
    const key = `${pt.date.getFullYear()}-${pt.date.getMonth()}`
    gdpMap.set(key, pt.value)
  }

  const result: DataPoint[] = []
  for (const pt of debt) {
    const key = `${pt.date.getFullYear()}-${pt.date.getMonth()}`
    const gdpVal = gdpMap.get(key)
    if (gdpVal && gdpVal !== 0) {
      // Debt in millions → billions: divide by 1000; GDP already in billions
      const ratio = (pt.value / 1000 / gdpVal) * 100
      result.push({ date: pt.date, value: ratio })
    }
  }
  return result
}

function calcRealHomePrices(homePrices: DataPoint[], cpi: DataPoint[]): DataPoint[] {
  // Find the base CPI (use 2000-01 as base if available, else first point)
  const baseCPI =
    cpi.find((p) => p.date.getFullYear() === 2000 && p.date.getMonth() === 0)?.value ??
    cpi[0]?.value ??
    100

  const cpiMap = new Map<string, number>()
  for (const pt of cpi) {
    const key = `${pt.date.getFullYear()}-${pt.date.getMonth()}`
    cpiMap.set(key, pt.value)
  }

  const result: DataPoint[] = []
  for (const pt of homePrices) {
    const key = `${pt.date.getFullYear()}-${pt.date.getMonth()}`
    const cpiVal = cpiMap.get(key)
    if (cpiVal && cpiVal !== 0) {
      result.push({ date: pt.date, value: (pt.value * baseCPI) / cpiVal })
    }
  }
  return result
}

export async function loadAllEconomicData(): Promise<AllEconomicData> {
  const [gdpRaw, unrateRaw, cpiRaw, mspusRaw, fedfundsRaw, gfdebtnRaw] = await Promise.all([
    loadCSV(gdpUrl),
    loadCSV(unrateUrl),
    loadCSV(cpiUrl),
    loadCSV(mspusUrl),
    loadCSV(fedfundsUrl),
    loadCSV(gfdebtnUrl),
  ])

  const gdp: EconomicSeries = {
    id: 'GDP',
    name: 'GDP',
    data: gdpRaw,
    unit: '$B',
    description: 'Gross Domestic Product (Billions of Dollars)',
  }

  const unemployment: EconomicSeries = {
    id: 'UNRATE',
    name: 'Unemployment Rate',
    data: unrateRaw,
    unit: '%',
    description: 'Unemployment Rate (Percent)',
  }

  const cpi: EconomicSeries = {
    id: 'CPIAUCSL',
    name: 'CPI',
    data: cpiRaw,
    unit: 'Index',
    description: 'Consumer Price Index for All Urban Consumers',
  }

  const homePrices: EconomicSeries = {
    id: 'MSPUS',
    name: 'Median Home Price',
    data: mspusRaw,
    unit: '$',
    description: 'Median Sales Price of Houses Sold (Dollars)',
  }

  const fedFunds: EconomicSeries = {
    id: 'FEDFUNDS',
    name: 'Fed Funds Rate',
    data: fedfundsRaw,
    unit: '%',
    description: 'Federal Funds Effective Rate (Percent)',
  }

  const nationalDebt: EconomicSeries = {
    id: 'GFDEBTN',
    name: 'National Debt',
    data: gfdebtnRaw,
    unit: '$M',
    description: 'Federal Debt: Total Public Debt (Millions of Dollars)',
  }

  const derived: DerivedMetrics = {
    inflationYoY: calcYoYInflation(cpiRaw),
    gdpGrowth: calcGDPGrowth(gdpRaw),
    debtToGdp: calcDebtToGDP(gfdebtnRaw, gdpRaw),
    realHomePrices: calcRealHomePrices(mspusRaw, cpiRaw),
  }

  return { gdp, unemployment, cpi, homePrices, fedFunds, nationalDebt, derived }
}

export function getLatestValue(series: DataPoint[]): DataPoint | undefined {
  return series[series.length - 1]
}

export function getRecentSlice(series: DataPoint[], count: number): DataPoint[] {
  return series.slice(-count)
}

export function calcCorrelation(a: DataPoint[], b: DataPoint[]): number {
  // Align series by date
  const aMap = new Map(a.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
  const bMap = new Map(b.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
  const keys = [...aMap.keys()].filter((k) => bMap.has(k))
  if (keys.length < 2) return 0

  const aVals = keys.map((k) => aMap.get(k)!)
  const bVals = keys.map((k) => bMap.get(k)!)
  const n = keys.length
  const meanA = aVals.reduce((s, v) => s + v, 0) / n
  const meanB = bVals.reduce((s, v) => s + v, 0) / n

  let num = 0,
    denA = 0,
    denB = 0
  for (let i = 0; i < n; i++) {
    const da = aVals[i]! - meanA
    const db = bVals[i]! - meanB
    num += da * db
    denA += da * da
    denB += db * db
  }
  const denom = Math.sqrt(denA * denB)
  return denom === 0 ? 0 : num / denom
}

export function filterByDateRange(series: DataPoint[], start: Date, end: Date): DataPoint[] {
  return series.filter((p) => p.date >= start && p.date <= end)
}
