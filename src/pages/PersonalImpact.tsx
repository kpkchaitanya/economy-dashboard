import { useState, useMemo, useEffect } from 'react'
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
  Divider,
  Collapse,
} from '@mui/material'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  TooltipProps,
  ReferenceLine,
} from 'recharts'
import { TrendingUp, TrendingDown, Remove } from '@mui/icons-material'
import { AllEconomicData } from '../types'
import {
  PersonalInputs,
  calcPurchasingPower,
  calcHousing,
  calcThenNow,
} from '../utils/personalCalc'

interface Props {
  data: AllEconomicData
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }
const CURRENT_YEAR = new Date().getFullYear()
const START_YEARS = Array.from({ length: CURRENT_YEAR - 1969 }, (_, i) => 1970 + i)

const LS_KEY = 'personalImpact_inputs'

function loadFromStorage(): Partial<PersonalInputs> {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? (JSON.parse(raw) as Partial<PersonalInputs>) : {}
  } catch {
    return {}
  }
}

function saveToStorage(inputs: PersonalInputs) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(inputs))
  } catch {
    // ignore
  }
}

function fmtMoney(v: number) {
  return `$${Math.round(v).toLocaleString()}`
}

function fmtPct(v: number) {
  return `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`
}

// ─── Tooltip ────────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: '#1e1e2e',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 6,
        padding: '8px 12px',
      }}
    >
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>{label}</div>
      {payload.map((e) => (
        <div key={e.name} style={{ color: e.color, fontSize: 13, fontWeight: 600 }}>
          {e.name}: {typeof e.value === 'number' ? fmtMoney(e.value) : '—'}
        </div>
      ))}
    </div>
  )
}

// ─── Section card ────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box
      sx={{
        bgcolor: '#13131a',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 2,
        p: 3,
        mb: 3,
      }}
    >
      <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, mb: 2, fontSize: 16 }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}

// ─── Stat highlight ──────────────────────────────────────────────────────────

function StatHighlight({
  label,
  value,
  sub,
  color = '#3b82f6',
}: {
  label: string
  value: string
  sub?: string
  color?: string
}) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: 12, mb: 0.5 }}>
        {label}
      </Typography>
      <Typography sx={{ color, fontWeight: 800, fontSize: 28, lineHeight: 1.1 }}>
        {value}
      </Typography>
      {sub && (
        <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, mt: 0.25 }}>{sub}</Typography>
      )}
    </Box>
  )
}

// ─── Then/Now card ────────────────────────────────────────────────────────────

function ThenNowCard({
  label,
  thenValue,
  nowValue,
  changePct,
  positiveIsGood,
}: {
  label: string
  thenValue: string
  nowValue: string
  changePct: number
  positiveIsGood: boolean
}) {
  const isPositive = changePct > 0
  const isGood = positiveIsGood ? isPositive : !isPositive
  const color = Math.abs(changePct) < 1 ? '#f59e0b' : isGood ? '#10b981' : '#ef4444'
  const Icon = Math.abs(changePct) < 1 ? Remove : isPositive ? TrendingUp : TrendingDown

  return (
    <Box
      sx={{
        bgcolor: '#0d0d14',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: 1.5,
        p: 2,
      }}
    >
      <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: 11, mb: 1 }}>{label}</Typography>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Box>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Then</Typography>
          <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>{thenValue}</Typography>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Icon sx={{ color, fontSize: 18 }} />
          <Typography sx={{ color, fontSize: 11, fontWeight: 700 }}>{fmtPct(changePct)}</Typography>
        </Box>
        <Box sx={{ textAlign: 'right' }}>
          <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Now</Typography>
          <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>{nowValue}</Typography>
        </Box>
      </Box>
    </Box>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export function PersonalImpact({ data }: Props) {
  const saved = useMemo(() => loadFromStorage(), [])

  const [startYear, setStartYear] = useState<number>(saved.startYear ?? 2000)
  const [startingSalary, setStartingSalary] = useState<string>(
    saved.startingSalary ? String(saved.startingSalary) : '',
  )
  const [currentSalary, setCurrentSalary] = useState<string>(
    saved.currentSalary ? String(saved.currentSalary) : '',
  )
  const [homePurchaseYear, setHomePurchaseYear] = useState<number | ''>(
    saved.homePurchaseYear ?? '',
  )
  const [homePurchasePrice, setHomePurchasePrice] = useState<string>(
    saved.homePurchasePrice ? String(saved.homePurchasePrice) : '',
  )

  const inputs: PersonalInputs = useMemo(
    () => ({
      startYear,
      startingSalary: Number(startingSalary) || 0,
      currentSalary: Number(currentSalary) || 0,
      homePurchaseYear: homePurchaseYear !== '' ? Number(homePurchaseYear) : null,
      homePurchasePrice: homePurchasePrice !== '' ? Number(homePurchasePrice) || null : null,
    }),
    [startYear, startingSalary, currentSalary, homePurchaseYear, homePurchasePrice],
  )

  // Persist to localStorage whenever inputs change
  useEffect(() => {
    saveToStorage(inputs)
  }, [inputs])

  const hasBasicInputs = inputs.startingSalary > 0 && inputs.currentSalary > 0
  const hasHomeInputs =
    inputs.homePurchaseYear != null &&
    inputs.homePurchasePrice != null &&
    inputs.homePurchasePrice > 0

  const ppResult = useMemo(
    () => calcPurchasingPower(inputs, data.cpi.data),
    [inputs, data.cpi.data],
  )

  const housingResult = useMemo(
    () =>
      hasHomeInputs ? calcHousing(inputs, data.homePrices.data, data.fedFunds.data) : null,
    [inputs, data.homePrices.data, data.fedFunds.data, hasHomeInputs],
  )

  const thenNowItems = useMemo(
    () =>
      calcThenNow(
        startYear,
        data.gdp.data,
        data.unemployment.data,
        data.derived.inflationYoY,
        data.homePrices.data,
        data.nationalDebt.data,
        data.fedFunds.data,
      ),
    [startYear, data],
  )

  const homeYears = useMemo(
    () =>
      Array.from({ length: CURRENT_YEAR - 1969 }, (_, i) => 1970 + i).filter(
        (y) => y <= startYear + 40,
      ),
    [startYear],
  )

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto', px: { xs: 2, md: 3 }, py: 3 }}>
      <Typography variant="h5" sx={{ color: '#fff', fontWeight: 700, mb: 0.5 }}>
        Personal Impact
      </Typography>
      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', mb: 3 }}>
        See how the economy has affected your life specifically
      </Typography>

      {/* ── Input Form ── */}
      <SectionCard title="Your Story">
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel sx={{ color: 'rgba(255,255,255,0.5)' }}>Year started working</InputLabel>
              <Select
                value={startYear}
                label="Year started working"
                onChange={(e) => setStartYear(Number(e.target.value))}
                sx={{
                  color: '#fff',
                  '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' },
                }}
              >
                {START_YEARS.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Starting salary ($)"
              value={startingSalary}
              onChange={(e) => setStartingSalary(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 45000"
              slotProps={{
                inputLabel: { sx: { color: 'rgba(255,255,255,0.5)' } },
                input: {
                  sx: {
                    color: '#fff',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' },
                  },
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Current salary ($)"
              value={currentSalary}
              onChange={(e) => setCurrentSalary(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 85000"
              slotProps={{
                inputLabel: { sx: { color: 'rgba(255,255,255,0.5)' } },
                input: {
                  sx: {
                    color: '#fff',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' },
                  },
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12 }}>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', my: 0.5 }} />
            <Typography sx={{ color: 'rgba(255,255,255,0.3)', fontSize: 11, mb: 1.5, mt: 1 }}>
              OPTIONAL — HOME OWNERSHIP
            </Typography>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel sx={{ color: 'rgba(255,255,255,0.5)' }}>Home purchase year</InputLabel>
              <Select
                value={homePurchaseYear}
                label="Home purchase year"
                onChange={(e) =>
                  setHomePurchaseYear(e.target.value === '' ? '' : Number(e.target.value))
                }
                sx={{
                  color: '#fff',
                  '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' },
                }}
              >
                <MenuItem value="">I don't own a home</MenuItem>
                {homeYears.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Home purchase price ($)"
              value={homePurchasePrice}
              onChange={(e) => setHomePurchasePrice(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="e.g. 250000"
              disabled={!homePurchaseYear}
              slotProps={{
                inputLabel: { sx: { color: 'rgba(255,255,255,0.5)' } },
                input: {
                  sx: {
                    color: '#fff',
                    '.MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.15)' },
                  },
                },
              }}
            />
          </Grid>
        </Grid>
      </SectionCard>

      {/* ── Section 1: Purchasing Power ── */}
      <Collapse in={hasBasicInputs}>
        <SectionCard title="Your Purchasing Power Story">
          {!ppResult.dataAvailable ? (
            <Typography sx={{ color: '#f59e0b', fontSize: 13 }}>
              CPI data is not available before {ppResult.earliestYear}. Please choose a later start
              year.
            </Typography>
          ) : (
            <>
              <Grid container spacing={3} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <StatHighlight
                    label={`Your $${Number(startingSalary).toLocaleString()} in ${startYear} equals`}
                    value={fmtMoney(ppResult.startingInTodayDollars)}
                    sub="in today's dollars"
                    color="#3b82f6"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <StatHighlight
                    label="Break-even raise needed"
                    value={`+${ppResult.breakEvenRaisePct.toFixed(1)}%`}
                    sub="just to match inflation"
                    color="#f59e0b"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <StatHighlight
                    label="Your actual salary growth"
                    value={`+${ppResult.salaryGrowthPct.toFixed(1)}%`}
                    sub={`vs ${ppResult.inflationGrowthPct.toFixed(1)}% inflation`}
                    color={ppResult.aheadOrBehind === 'ahead' ? '#10b981' : '#ef4444'}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <StatHighlight
                    label="Real purchasing power"
                    value={ppResult.aheadOrBehind === 'even' ? 'Even' : ppResult.aheadOrBehind === 'ahead' ? `+${ppResult.delta.toFixed(1)}% ahead` : `${ppResult.delta.toFixed(1)}% behind`}
                    sub="vs inflation"
                    color={ppResult.aheadOrBehind === 'ahead' ? '#10b981' : ppResult.aheadOrBehind === 'behind' ? '#ef4444' : '#f59e0b'}
                  />
                </Grid>
              </Grid>

              <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, mb: 2 }}>
                {ppResult.aheadOrBehind === 'ahead'
                  ? `Your salary grew ${ppResult.salaryGrowthPct.toFixed(1)}% while inflation grew ${ppResult.inflationGrowthPct.toFixed(1)}%. You're ahead by ${ppResult.delta.toFixed(1)}%.`
                  : ppResult.aheadOrBehind === 'behind'
                    ? `Your salary grew ${ppResult.salaryGrowthPct.toFixed(1)}% while inflation grew ${ppResult.inflationGrowthPct.toFixed(1)}%. You're behind by ${Math.abs(ppResult.delta).toFixed(1)}%.`
                    : `Your salary growth roughly matched inflation.`}
              </Typography>

              <Box sx={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={ppResult.chartData}
                    margin={{ top: 5, right: 20, bottom: 0, left: 10 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.05)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="year"
                      tick={TICK_STYLE}
                      axisLine={false}
                      tickLine={false}
                      interval={Math.max(1, Math.floor(ppResult.chartData.length / 8))}
                      label={{
                        value: 'Years into your career',
                        position: 'insideBottom',
                        offset: -2,
                        fill: 'rgba(255,255,255,0.3)',
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      tick={TICK_STYLE}
                      axisLine={false}
                      tickLine={false}
                      width={70}
                      tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <ReferenceLine
                      y={inputs.currentSalary}
                      stroke="#10b981"
                      strokeDasharray="4 3"
                      label={{
                        value: 'Your current salary',
                        fill: '#10b981',
                        fontSize: 10,
                        position: 'insideTopRight',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="realValue"
                      name="Purchasing power of your starting salary"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Box>
              <Typography sx={{ color: 'rgba(255,255,255,0.3)', fontSize: 11, mt: 1 }}>
                Blue line: real value of your {startYear} salary over time (inflation-adjusted to
                that year's dollars). Green dashed: your current salary.
              </Typography>
            </>
          )}
        </SectionCard>
      </Collapse>

      {/* ── Section 2: Housing ── */}
      <Collapse in={hasHomeInputs}>
        {housingResult && (
          <SectionCard title="Your Housing Story">
            {!housingResult.dataAvailable ? (
              <Typography sx={{ color: '#f59e0b', fontSize: 13 }}>
                Home price data is not available before {housingResult.earliestYear}. Please choose
                a later purchase year.
              </Typography>
            ) : (
              <>
                <Grid container spacing={3} sx={{ mb: 3 }}>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatHighlight
                      label="Estimated home value today"
                      value={fmtMoney(housingResult.estimatedCurrentValue)}
                      sub={`bought for ${fmtMoney(inputs.homePurchasePrice!)}`}
                      color="#10b981"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatHighlight
                      label={`Your ${inputs.homePurchaseYear} mortgage rate (est.)`}
                      value={`${housingResult.purchaseYearRate.toFixed(2)}%`}
                      sub="Fed rate + 2.5% spread"
                      color="#3b82f6"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatHighlight
                      label="Estimated monthly payment then"
                      value={fmtMoney(housingResult.purchaseMonthlyPayment)}
                      sub="30-yr fixed"
                      color="#3b82f6"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <StatHighlight
                      label="Same home today would cost"
                      value={fmtMoney(housingResult.currentMonthlyPayment)}
                      sub={`/mo at ${housingResult.currentRate.toFixed(2)}%`}
                      color={
                        housingResult.currentMonthlyPayment > housingResult.purchaseMonthlyPayment
                          ? '#ef4444'
                          : '#10b981'
                      }
                    />
                  </Grid>
                </Grid>

                <Box sx={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={housingResult.chartData}
                      margin={{ top: 5, right: 20, bottom: 0, left: 10 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.05)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="year"
                        tick={TICK_STYLE}
                        axisLine={false}
                        tickLine={false}
                        interval={Math.max(1, Math.floor(housingResult.chartData.length / 8))}
                        label={{
                          value: 'Years since your purchase',
                          position: 'insideBottom',
                          offset: -2,
                          fill: 'rgba(255,255,255,0.3)',
                          fontSize: 11,
                        }}
                      />
                      <YAxis
                        tick={TICK_STYLE}
                        axisLine={false}
                        tickLine={false}
                        width={80}
                        tickFormatter={(v: number) =>
                          v >= 1_000_000
                            ? `$${(v / 1_000_000).toFixed(1)}M`
                            : `$${(v / 1000).toFixed(0)}k`
                        }
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="estimatedValue"
                        name="Estimated home value"
                        stroke="#10b981"
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
                <Typography sx={{ color: 'rgba(255,255,255,0.3)', fontSize: 11, mt: 1 }}>
                  Estimated value trajectory based on national median home price growth (MSPUS).
                  Mortgage rate = Fed Funds + 2.5% spread.
                </Typography>
              </>
            )}
          </SectionCard>
        )}
      </Collapse>

      {/* ── Section 3: Then vs Now ── */}
      <SectionCard title={`What Changed During Your Career (${startYear} → Now)`}>
        <Grid container spacing={1.5}>
          {thenNowItems.map((item) => (
            <Grid key={item.label} size={{ xs: 12, sm: 6, md: 4 }}>
              <ThenNowCard {...item} />
            </Grid>
          ))}
        </Grid>
      </SectionCard>
    </Box>
  )
}
