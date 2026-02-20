import { useMemo } from 'react'
import { Box, Typography } from '@mui/material'
import { KPICard } from '../components/KPICard'
import { GDPChart } from '../components/GDPChart'
import { InflationChart } from '../components/InflationChart'
import { HousingChart } from '../components/HousingChart'
import { DebtChart } from '../components/DebtChart'
import { RecessionComparison } from '../components/RecessionComparison'
import { AllEconomicData, KPICardData } from '../types'
import { getLatestValue, getRecentSlice } from '../utils/dataLoader'
import { formatGDP, formatDebt, formatPercent, formatLargeNumber } from '../utils/formatters'

interface Props {
  data: AllEconomicData
  showEvents?: boolean
}

function getTrend(series: { value: number }[]): 'up' | 'down' | 'flat' {
  if (series.length < 2) return 'flat'
  const last = series[series.length - 1]?.value ?? 0
  const prev = series[series.length - 2]?.value ?? 0
  const delta = last - prev
  if (Math.abs(delta) < 0.001 * Math.abs(prev)) return 'flat'
  return delta > 0 ? 'up' : 'down'
}

export function Dashboard({ data, showEvents = false }: Props) {
  const kpis = useMemo((): KPICardData[] => {
    const { gdp, unemployment, homePrices, fedFunds, nationalDebt, derived } = data

    const latestGDP = getLatestValue(gdp.data)
    const latestUNRATE = getLatestValue(unemployment.data)
    const latestInfl = getLatestValue(derived.inflationYoY)
    const latestHP = getLatestValue(homePrices.data)
    const latestFed = getLatestValue(fedFunds.data)
    const latestDebt = getLatestValue(nationalDebt.data)

    return [
      {
        title: 'GDP',
        value: latestGDP ? formatGDP(latestGDP.value) : '—',
        trend: getTrend(getRecentSlice(gdp.data, 4)),
        trendPositive: true,
        sparklineData: getRecentSlice(gdp.data, 20),
        unit: '$B',
        description: `Q${Math.ceil((latestGDP?.date.getMonth() ?? 0 + 1) / 3)} ${latestGDP?.date.getFullYear() ?? ''}`,
      },
      {
        title: 'Unemployment',
        value: latestUNRATE ? formatPercent(latestUNRATE.value) : '—',
        trend: getTrend(getRecentSlice(unemployment.data, 4)),
        trendPositive: getTrend(getRecentSlice(unemployment.data, 4)) === 'down',
        sparklineData: getRecentSlice(unemployment.data, 24),
        unit: '%',
        description: latestUNRATE?.date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) ?? '',
      },
      {
        title: 'Inflation (YoY)',
        value: latestInfl ? formatPercent(latestInfl.value) : '—',
        trend: getTrend(getRecentSlice(derived.inflationYoY, 4)),
        trendPositive: getTrend(getRecentSlice(derived.inflationYoY, 4)) === 'down',
        sparklineData: getRecentSlice(derived.inflationYoY, 24),
        unit: '%',
        description: 'CPI year-over-year',
      },
      {
        title: 'Median Home Price',
        value: latestHP ? formatLargeNumber(latestHP.value, '$') : '—',
        trend: getTrend(getRecentSlice(homePrices.data, 4)),
        trendPositive: false,
        sparklineData: getRecentSlice(homePrices.data, 20),
        unit: '$',
        description: latestHP?.date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) ?? '',
      },
      {
        title: 'Fed Funds Rate',
        value: latestFed ? formatPercent(latestFed.value) : '—',
        trend: getTrend(getRecentSlice(fedFunds.data, 4)),
        trendPositive: false,
        sparklineData: getRecentSlice(fedFunds.data, 24),
        unit: '%',
        description: 'Effective rate',
      },
      {
        title: 'National Debt',
        value: latestDebt ? formatDebt(latestDebt.value) : '—',
        trend: getTrend(getRecentSlice(nationalDebt.data, 4)),
        trendPositive: false,
        sparklineData: getRecentSlice(nationalDebt.data, 20),
        unit: '$M',
        description: 'Total public debt',
      },
    ]
  }, [data])

  return (
    <Box id="dashboard-content" sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 2, md: 3 }, py: 3 }}>
      <Typography variant="h5" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
        Economic Overview
      </Typography>
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', mb: 3 }}>
        Key economic indicators — latest values from the Federal Reserve
      </Typography>

      {/* KPI Row */}
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 4 }}>
        {kpis.map((kpi) => (
          <KPICard key={kpi.title} kpi={kpi} />
        ))}
      </Box>

      {/* Charts */}
      <GDPChart gdp={data.gdp.data} showEvents={showEvents} />
      <InflationChart inflation={data.derived.inflationYoY} fedFunds={data.fedFunds.data} showEvents={showEvents} />
      <HousingChart homePrices={data.homePrices.data} realHomePrices={data.derived.realHomePrices} showEvents={showEvents} />
      <DebtChart nationalDebt={data.nationalDebt.data} debtToGdp={data.derived.debtToGdp} showEvents={showEvents} />

      {/* Recession Comparison Panel */}
      <RecessionComparison data={data} />
    </Box>
  )
}
