export interface DataPoint {
  date: Date
  value: number
}

export type SeriesId =
  | 'GDP'
  | 'UNRATE'
  | 'CPIAUCSL'
  | 'MSPUS'
  | 'FEDFUNDS'
  | 'GFDEBTN'
  | 'INFLATION_YOY'
  | 'GDP_GROWTH'
  | 'DEBT_TO_GDP'
  | 'REAL_HOME_PRICES'

export interface EconomicSeries {
  id: SeriesId
  name: string
  data: DataPoint[]
  unit: string
  description: string
}

export interface DerivedMetrics {
  inflationYoY: DataPoint[]
  gdpGrowth: DataPoint[]
  debtToGdp: DataPoint[]
  realHomePrices: DataPoint[]
}

export interface AllEconomicData {
  gdp: EconomicSeries
  unemployment: EconomicSeries
  cpi: EconomicSeries
  homePrices: EconomicSeries
  fedFunds: EconomicSeries
  nationalDebt: EconomicSeries
  derived: DerivedMetrics
}

export interface RecessionPeriod {
  start: Date
  end: Date
  label: string
}

export interface KPICardData {
  title: string
  value: string
  trend: 'up' | 'down' | 'flat'
  trendPositive: boolean
  sparklineData: DataPoint[]
  unit: string
  description: string
}
