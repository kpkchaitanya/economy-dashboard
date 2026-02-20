import { useState, useMemo, useCallback, useEffect } from 'react'
import {
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Slider,
  Button,
} from '@mui/material'
import { ContentCopy, Check } from '@mui/icons-material'
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  TooltipProps,
} from 'recharts'
import { useSearchParams } from 'react-router-dom'
import { AllEconomicData, DataPoint, SeriesId } from '../types'
import { calcCorrelation, filterByDateRange } from '../utils/dataLoader'

interface Props {
  data: AllEconomicData
}

interface SeriesOption {
  id: SeriesId
  name: string
  data: DataPoint[]
  unit: string
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

const PRESETS: { label: string; a: SeriesId; b: SeriesId }[] = [
  { label: 'Inflation vs Fed Rate', a: 'INFLATION_YOY', b: 'FEDFUNDS' },
  { label: 'Housing vs Interest Rates', a: 'MSPUS', b: 'FEDFUNDS' },
  { label: 'Debt vs GDP', a: 'GFDEBTN', b: 'GDP' },
]

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '8px 12px' }}>
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((entry) => (
        <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : '—'}
        </div>
      ))}
    </div>
  )
}

export function Explore({ data }: Props) {
  const [searchParams, setSearchParams] = useSearchParams()

  const allSeries: SeriesOption[] = useMemo(
    () => [
      { id: 'GDP', name: 'GDP ($B)', data: data.gdp.data, unit: '$B' },
      { id: 'UNRATE', name: 'Unemployment Rate (%)', data: data.unemployment.data, unit: '%' },
      { id: 'CPIAUCSL', name: 'CPI Index', data: data.cpi.data, unit: 'Index' },
      { id: 'MSPUS', name: 'Median Home Price ($)', data: data.homePrices.data, unit: '$' },
      { id: 'FEDFUNDS', name: 'Fed Funds Rate (%)', data: data.fedFunds.data, unit: '%' },
      { id: 'GFDEBTN', name: 'National Debt ($M)', data: data.nationalDebt.data, unit: '$M' },
      { id: 'INFLATION_YOY', name: 'Inflation YoY (%)', data: data.derived.inflationYoY, unit: '%' },
      { id: 'GDP_GROWTH', name: 'GDP Growth Rate (%)', data: data.derived.gdpGrowth, unit: '%' },
      { id: 'DEBT_TO_GDP', name: 'Debt/GDP (%)', data: data.derived.debtToGdp, unit: '%' },
      { id: 'REAL_HOME_PRICES', name: 'Real Home Prices ($)', data: data.derived.realHomePrices, unit: '$' },
    ],
    [data]
  )

  const allDates = useMemo(() => {
    const allPoints = [...data.gdp.data, ...data.fedFunds.data]
    const sorted = allPoints.map((p) => p.date.getTime()).sort((a, b) => a - b)
    return { min: sorted[0] ?? 0, max: sorted[sorted.length - 1] ?? 0 }
  }, [data])

  const [seriesAId, setSeriesAId] = useState<SeriesId>(
    () => (searchParams.get('series1') as SeriesId) || 'INFLATION_YOY'
  )
  const [seriesBId, setSeriesBId] = useState<SeriesId>(
    () => (searchParams.get('series2') as SeriesId) || 'FEDFUNDS'
  )
  const [dateRange, setDateRange] = useState<[number, number]>(() => {
    const sp = searchParams.get('start')
    const ep = searchParams.get('end')
    const start =
      sp && !isNaN(new Date(sp).getTime())
        ? new Date(sp).getTime()
        : new Date('1970-01-01').getTime()
    const end =
      ep && !isNaN(new Date(ep).getTime())
        ? Math.min(new Date(ep).getTime(), allDates.max)
        : allDates.max
    return [start, end]
  })

  const [copied, setCopied] = useState(false)

  // Sync state → URL (replace, so slider moves don't flood history)
  useEffect(() => {
    setSearchParams(
      {
        series1: seriesAId,
        series2: seriesBId,
        start: new Date(dateRange[0]).toISOString().slice(0, 10),
        end: new Date(dateRange[1]).toISOString().slice(0, 10),
      },
      { replace: true }
    )
  }, [seriesAId, seriesBId, dateRange, setSearchParams])

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const seriesA = allSeries.find((s) => s.id === seriesAId)!
  const seriesB = allSeries.find((s) => s.id === seriesBId)!

  const filteredA = useMemo(
    () => filterByDateRange(seriesA.data, new Date(dateRange[0]), new Date(dateRange[1])),
    [seriesA.data, dateRange]
  )
  const filteredB = useMemo(
    () => filterByDateRange(seriesB.data, new Date(dateRange[0]), new Date(dateRange[1])),
    [seriesB.data, dateRange]
  )

  const correlation = useMemo(() => calcCorrelation(filteredA, filteredB), [filteredA, filteredB])

  const chartData = useMemo(() => {
    const mapA = new Map(filteredA.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    const mapB = new Map(filteredB.map((p) => [p.date.toISOString().slice(0, 7), p.value]))
    const keys = new Set([...mapA.keys(), ...mapB.keys()])
    return [...keys]
      .sort()
      .map((k) => ({
        date: k,
        a: mapA.get(k) ?? null,
        b: mapB.get(k) ?? null,
      }))
  }, [filteredA, filteredB])

  const applyPreset = useCallback(
    (preset: (typeof PRESETS)[0]) => {
      setSeriesAId(preset.a)
      setSeriesBId(preset.b)
    },
    []
  )

  const corrColor =
    Math.abs(correlation) > 0.7 ? '#10b981' : Math.abs(correlation) > 0.4 ? '#f59e0b' : '#ef4444'

  const sliderMin = new Date('1948-01-01').getTime()
  const sliderMax = allDates.max

  return (
    <Box sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 2, md: 3 }, py: 3 }}>
      <Typography variant="h5" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
        Explore
      </Typography>
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', mb: 3 }}>
        Overlay any two indicators to discover relationships
      </Typography>

      {/* Preset buttons */}
      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mb: 3 }}>
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            variant="outlined"
            size="small"
            onClick={() => applyPreset(p)}
            sx={{
              borderColor: 'rgba(59,130,246,0.4)',
              color: '#3b82f6',
              textTransform: 'none',
              fontSize: 12,
              '&:hover': { borderColor: '#3b82f6', bgcolor: 'rgba(59,130,246,0.08)' },
            }}
          >
            {p.label}
          </Button>
        ))}
      </Box>

      {/* Controls */}
      <Box
        sx={{
          bgcolor: '#13131a',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 2,
          p: 3,
          mb: 3,
          display: 'flex',
          gap: 3,
          flexWrap: 'wrap',
          alignItems: 'flex-end',
        }}
      >
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel sx={{ color: 'rgba(255,255,255,0.5)' }}>Series A (left axis)</InputLabel>
          <Select
            value={seriesAId}
            label="Series A (left axis)"
            onChange={(e) => setSeriesAId(e.target.value as SeriesId)}
            sx={{ color: '#3b82f6', '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' } }}
          >
            {allSeries.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel sx={{ color: 'rgba(255,255,255,0.5)' }}>Series B (right axis)</InputLabel>
          <Select
            value={seriesBId}
            label="Series B (right axis)"
            onChange={(e) => setSeriesBId(e.target.value as SeriesId)}
            sx={{ color: '#10b981', '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' } }}
          >
            {allSeries.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Box sx={{ flex: 1, minWidth: 240 }}>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', mb: 1, display: 'block' }}>
            Date Range: {new Date(dateRange[0]).getFullYear()} – {new Date(dateRange[1]).getFullYear()}
          </Typography>
          <Slider
            value={dateRange}
            onChange={(_e, v) => setDateRange(v as [number, number])}
            min={sliderMin}
            max={sliderMax}
            step={365 * 24 * 60 * 60 * 1000}
            sx={{ color: '#3b82f6' }}
          />
        </Box>

        <Chip
          label={`r = ${correlation.toFixed(3)}`}
          sx={{
            bgcolor: `${corrColor}20`,
            color: corrColor,
            border: `1px solid ${corrColor}50`,
            fontWeight: 700,
            fontSize: 13,
          }}
        />
      </Box>

      {/* Chart */}
      <Box
        sx={{
          bgcolor: '#13131a',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 2,
          p: 3,
          mb: 3,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box>
            <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 600 }}>
              {seriesA.name} vs {seriesB.name}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>
              Correlation coefficient: {correlation.toFixed(3)} ·{' '}
              {Math.abs(correlation) > 0.7
                ? 'Strong'
                : Math.abs(correlation) > 0.4
                  ? 'Moderate'
                  : 'Weak'}{' '}
              {correlation > 0 ? 'positive' : 'negative'} correlation
            </Typography>
          </Box>

          {/* Copy Link button */}
          <Button
            size="small"
            variant="outlined"
            startIcon={copied ? <Check sx={{ fontSize: 15 }} /> : <ContentCopy sx={{ fontSize: 15 }} />}
            onClick={handleCopyLink}
            sx={{
              borderColor: copied ? 'rgba(16,185,129,0.5)' : 'rgba(255,255,255,0.15)',
              color: copied ? '#10b981' : 'rgba(255,255,255,0.5)',
              textTransform: 'none',
              fontSize: 12,
              py: 0.5,
              transition: 'all 0.2s',
              '&:hover': {
                borderColor: 'rgba(255,255,255,0.3)',
                color: '#fff',
                bgcolor: 'transparent',
              },
            }}
          >
            {copied ? 'Copied!' : 'Copy Link'}
          </Button>
        </Box>

        <Box sx={{ height: 360 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 55, bottom: 0, left: 10 }}>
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
                width={65}
                tickFormatter={(v: number) => v.toFixed(1)}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={TICK_STYLE}
                axisLine={false}
                tickLine={false}
                width={55}
                tickFormatter={(v: number) => v.toFixed(1)}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ paddingTop: 8 }}
                formatter={(value) => (
                  <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>{value}</span>
                )}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="a"
                name={seriesA.name}
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="b"
                name={seriesB.name}
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </Box>
      </Box>
    </Box>
  )
}
