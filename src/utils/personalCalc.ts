import { DataPoint } from '../types'
import { closestValue } from './recessionStats'

export interface PersonalInputs {
  startYear: number
  startingSalary: number
  currentSalary: number
  homePurchaseYear: number | null
  homePurchasePrice: number | null
}

export interface PurchasingPowerResult {
  startingInTodayDollars: number
  breakEvenRaisePct: number
  salaryGrowthPct: number
  inflationGrowthPct: number
  delta: number
  aheadOrBehind: 'ahead' | 'behind' | 'even'
  chartData: { year: string; realValue: number }[]
  dataAvailable: boolean
  earliestYear: number
}

export interface HousingResult {
  estimatedCurrentValue: number
  purchaseYearRate: number
  currentRate: number
  purchaseMonthlyPayment: number
  currentMonthlyPayment: number
  chartData: { year: string; estimatedValue: number }[]
  dataAvailable: boolean
  earliestYear: number
}

export interface ThenNowItem {
  label: string
  thenValue: string
  nowValue: string
  changePct: number
  positiveIsGood: boolean
}

/** Find the value for a given year (uses January 1 of that year as target) */
export function valueForYear(data: DataPoint[], year: number): number | undefined {
  if (!data.length) return undefined
  const target = new Date(year, 0, 1)
  return closestValue(data, target)
}

/** Find the earliest year present in a data series */
export function earliestYear(data: DataPoint[]): number {
  if (!data.length) return 1948
  return data[0]!.date.getFullYear()
}

/** Standard 30-year fixed monthly mortgage payment */
export function monthlyPayment(principal: number, annualRatePct: number): number {
  if (annualRatePct <= 0) return principal / 360
  const r = annualRatePct / 100 / 12
  const n = 360
  return (principal * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
}

export function calcPurchasingPower(
  inputs: PersonalInputs,
  cpiData: DataPoint[],
): PurchasingPowerResult {
  const earliest = earliestYear(cpiData)
  const dataAvailable = inputs.startYear >= earliest

  const startCPI = valueForYear(cpiData, inputs.startYear)
  const currentCPI = cpiData[cpiData.length - 1]?.value

  if (!dataAvailable || !startCPI || !currentCPI) {
    return {
      startingInTodayDollars: 0,
      breakEvenRaisePct: 0,
      salaryGrowthPct: 0,
      inflationGrowthPct: 0,
      delta: 0,
      aheadOrBehind: 'even',
      chartData: [],
      dataAvailable: false,
      earliestYear: earliest,
    }
  }

  const multiplier = currentCPI / startCPI
  const startingInTodayDollars = inputs.startingSalary * multiplier
  const breakEvenRaisePct = (multiplier - 1) * 100
  const salaryGrowthPct =
    ((inputs.currentSalary - inputs.startingSalary) / inputs.startingSalary) * 100
  const inflationGrowthPct = breakEvenRaisePct
  const delta = salaryGrowthPct - inflationGrowthPct
  const aheadOrBehind: 'ahead' | 'behind' | 'even' =
    delta > 0.5 ? 'ahead' : delta < -0.5 ? 'behind' : 'even'

  // Build chart: real value of starting salary each year
  const currentYear = new Date().getFullYear()
  const chartData: { year: string; realValue: number }[] = []
  for (let y = inputs.startYear; y <= currentYear; y++) {
    const cpiY = valueForYear(cpiData, y)
    if (cpiY && startCPI) {
      chartData.push({
        year: String(y),
        realValue: Math.round(inputs.startingSalary * (startCPI / cpiY)),
      })
    }
  }

  return {
    startingInTodayDollars: Math.round(startingInTodayDollars),
    breakEvenRaisePct,
    salaryGrowthPct,
    inflationGrowthPct,
    delta,
    aheadOrBehind,
    chartData,
    dataAvailable: true,
    earliestYear: earliest,
  }
}

export function calcHousing(
  inputs: PersonalInputs,
  homePricesData: DataPoint[],
  fedFundsData: DataPoint[],
): HousingResult | null {
  if (!inputs.homePurchaseYear || !inputs.homePurchasePrice) return null

  const earliest = earliestYear(homePricesData)
  const dataAvailable = inputs.homePurchaseYear >= earliest

  const mspusPurchase = valueForYear(homePricesData, inputs.homePurchaseYear)
  const mspusCurrent = homePricesData[homePricesData.length - 1]?.value
  const fedPurchase = valueForYear(fedFundsData, inputs.homePurchaseYear)
  const fedCurrent = fedFundsData[fedFundsData.length - 1]?.value

  if (!dataAvailable || !mspusPurchase || !mspusCurrent || fedPurchase == null || fedCurrent == null) {
    return {
      estimatedCurrentValue: 0,
      purchaseYearRate: 0,
      currentRate: 0,
      purchaseMonthlyPayment: 0,
      currentMonthlyPayment: 0,
      chartData: [],
      dataAvailable: false,
      earliestYear: earliest,
    }
  }

  const purchaseYearRate = fedPurchase + 2.5
  const currentRate = fedCurrent + 2.5
  const estimatedCurrentValue = Math.round(
    inputs.homePurchasePrice * (mspusCurrent / mspusPurchase),
  )

  const purchaseMonthlyPayment = monthlyPayment(inputs.homePurchasePrice, purchaseYearRate)
  const currentMonthlyPayment = monthlyPayment(estimatedCurrentValue, currentRate)

  // Value trajectory
  const currentYear = new Date().getFullYear()
  const chartData: { year: string; estimatedValue: number }[] = []
  for (let y = inputs.homePurchaseYear; y <= currentYear; y++) {
    const mspusY = valueForYear(homePricesData, y)
    if (mspusY) {
      chartData.push({
        year: String(y),
        estimatedValue: Math.round(inputs.homePurchasePrice * (mspusY / mspusPurchase)),
      })
    }
  }

  return {
    estimatedCurrentValue,
    purchaseYearRate,
    currentRate,
    purchaseMonthlyPayment: Math.round(purchaseMonthlyPayment),
    currentMonthlyPayment: Math.round(currentMonthlyPayment),
    chartData,
    dataAvailable: true,
    earliestYear: earliest,
  }
}

export function calcThenNow(
  startYear: number,
  gdpData: DataPoint[],
  unemploymentData: DataPoint[],
  inflationYoYData: DataPoint[],
  homePricesData: DataPoint[],
  nationalDebtData: DataPoint[],
  fedFundsData: DataPoint[],
): ThenNowItem[] {
  const fmt = (v: number | undefined, decimals = 1) =>
    v != null ? v.toFixed(decimals) : '—'
  const fmtDollars = (v: number | undefined) =>
    v != null ? `$${Math.round(v).toLocaleString()}` : '—'
  const fmtGDP = (v: number | undefined) =>
    v != null ? `$${(v / 1000).toFixed(1)}T` : '—'          // GDP is in $B → convert to $T
  const fmtDebt = (v: number | undefined) =>
    v != null ? `$${(v / 1_000_000).toFixed(1)}T` : '—'     // Debt is in $M → convert to $T

  const thenGDP = valueForYear(gdpData, startYear)
  const nowGDP = gdpData[gdpData.length - 1]?.value
  const thenU = valueForYear(unemploymentData, startYear)
  const nowU = unemploymentData[unemploymentData.length - 1]?.value
  const thenInf = valueForYear(inflationYoYData, startYear)
  const nowInf = inflationYoYData[inflationYoYData.length - 1]?.value
  const thenHome = valueForYear(homePricesData, startYear)
  const nowHome = homePricesData[homePricesData.length - 1]?.value
  const thenDebt = valueForYear(nationalDebtData, startYear)
  const nowDebt = nationalDebtData[nationalDebtData.length - 1]?.value
  const thenFed = valueForYear(fedFundsData, startYear)
  const nowFed = fedFundsData[fedFundsData.length - 1]?.value

  const pctChange = (then: number | undefined, now: number | undefined) =>
    then && now ? ((now - then) / Math.abs(then)) * 100 : 0

  return [
    {
      label: 'GDP',
      thenValue: fmtGDP(thenGDP),
      nowValue: fmtGDP(nowGDP),
      changePct: pctChange(thenGDP, nowGDP),
      positiveIsGood: true,
    },
    {
      label: 'Unemployment',
      thenValue: `${fmt(thenU)}%`,
      nowValue: `${fmt(nowU)}%`,
      changePct: pctChange(thenU, nowU),
      positiveIsGood: false,
    },
    {
      label: 'Inflation Rate',
      thenValue: `${fmt(thenInf)}%`,
      nowValue: `${fmt(nowInf)}%`,
      changePct: pctChange(thenInf, nowInf),
      positiveIsGood: false,
    },
    {
      label: 'Median Home Price',
      thenValue: fmtDollars(thenHome),
      nowValue: fmtDollars(nowHome),
      changePct: pctChange(thenHome, nowHome),
      positiveIsGood: true,
    },
    {
      label: 'National Debt',
      thenValue: fmtDebt(thenDebt),
      nowValue: fmtDebt(nowDebt),
      changePct: pctChange(thenDebt, nowDebt),
      positiveIsGood: false,
    },
    {
      label: 'Fed Funds Rate',
      thenValue: `${fmt(thenFed)}%`,
      nowValue: `${fmt(nowFed)}%`,
      changePct: pctChange(thenFed, nowFed),
      positiveIsGood: false,
    },
  ]
}
