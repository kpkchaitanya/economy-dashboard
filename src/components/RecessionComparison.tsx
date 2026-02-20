import { useMemo, useState } from 'react'
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Collapse,
  Button,
} from '@mui/material'
import { ExpandMore, ExpandLess } from '@mui/icons-material'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  TooltipProps,
} from 'recharts'
import { AllEconomicData } from '../types'
import { RECESSIONS } from '../utils/recessions'
import { RecessionStats, OverlayRow, calcStats, calcOverlayData } from '../utils/recessionStats'

interface Props {
  data: AllEconomicData
}

const RECESSION_COLORS: Record<string, string> = {
  '1973–75': '#ef4444',
  '1980':    '#f59e0b',
  '1981–82': '#10b981',
  '1990–91': '#3b82f6',
  '2001':    '#8b5cf6',
  '2008–09': '#ec4899',
  '2020':    '#06b6d4',
}

const TICK_STYLE = { fill: 'rgba(255,255,255,0.4)', fontSize: 11 }

// ─── Tooltip ─────────────────────────────────────────────────────────────────

function OverlayTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  const q = Number(label)
  const qLabel = q === 0 ? 'Start' : q > 0 ? `+${q}Q` : `${q}Q`
  return (
    <div
      style={{
        background: '#1e1e2e',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 6,
        padding: '8px 12px',
      }}
    >
      <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11, marginBottom: 4 }}>
        Quarter {qLabel}
      </div>
      {payload.map((entry) => (
        <div key={entry.name} style={{ color: entry.color, fontSize: 12, fontWeight: 600 }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : '—'}
        </div>
      ))}
    </div>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RecessionComparison({ data }: Props) {
  const [expanded, setExpanded] = useState(false)
  const stats = useMemo(() => calcStats(data), [data])
  const overlayData = useMemo(() => calcOverlayData(data), [data])
  const recessionLabels = RECESSIONS.filter((r) => r.start.getFullYear() >= 1970).map((r) => r.label)

  const cellSx = {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    borderColor: 'rgba(255,255,255,0.06)',
    py: 1,
  }
  const headSx = {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    borderColor: 'rgba(255,255,255,0.08)',
    pb: 1,
  }

  return (
    <Box
      sx={{
        bgcolor: '#13131a',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 2,
        mb: 3,
        overflow: 'hidden',
      }}
    >
      {/* Header / toggle */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          py: 2,
          cursor: 'pointer',
          '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
        }}
        onClick={() => setExpanded((v) => !v)}
      >
        <Box>
          <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 600 }}>
            Recession Comparison
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>
            All recessions since 1970 · Duration, depth, and recovery side-by-side
          </Typography>
        </Box>
        <Button
          size="small"
          endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
          sx={{ color: 'rgba(255,255,255,0.5)', textTransform: 'none', fontSize: 12 }}
        >
          {expanded ? 'Collapse' : 'Expand'}
        </Button>
      </Box>

      <Collapse in={expanded}>
        <Box sx={{ px: 3, pb: 3 }}>
          {/* Stats table */}
          <Box sx={{ overflowX: 'auto', mb: 4 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={headSx}>Recession</TableCell>
                  <TableCell sx={headSx} align="right">Duration</TableCell>
                  <TableCell sx={headSx} align="right">Peak Unemployment</TableCell>
                  <TableCell sx={headSx} align="right">GDP Decline</TableCell>
                  <TableCell sx={headSx} align="right">Recovery (from start)</TableCell>
                  <TableCell sx={headSx} align="right">Fed Rate Start → End</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.map((s) => (
                  <TableRow key={s.label} sx={{ '&:last-child td': { border: 0 } }}>
                    <TableCell sx={{ ...cellSx, fontWeight: 600 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box
                          sx={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            bgcolor: RECESSION_COLORS[s.label] ?? '#888',
                            flexShrink: 0,
                          }}
                        />
                        {s.label}
                      </Box>
                    </TableCell>
                    <TableCell sx={cellSx} align="right">
                      {s.durationMonths} mo
                    </TableCell>
                    <TableCell
                      sx={{ ...cellSx, color: s.peakUnemployment > 8 ? '#ef4444' : '#f59e0b' }}
                      align="right"
                    >
                      {s.peakUnemployment.toFixed(1)}%
                    </TableCell>
                    <TableCell
                      sx={{ ...cellSx, color: s.gdpDeclinePct > 3 ? '#ef4444' : '#f59e0b' }}
                      align="right"
                    >
                      {s.gdpDeclinePct > 0 ? `−${s.gdpDeclinePct.toFixed(1)}%` : '< 0.1%'}
                    </TableCell>
                    <TableCell sx={cellSx} align="right">
                      {s.recoveryMonths != null ? `${s.recoveryMonths} mo` : 'N/A'}
                    </TableCell>
                    <TableCell sx={cellSx} align="right">
                      {s.fedRateStart.toFixed(1)}% → {s.fedRateEnd.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>

          {/* Overlay chart */}
          <Typography variant="body2" sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>
            GDP Recovery Paths
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mb: 2 }}>
            GDP indexed to 100 at recession start (Quarter 0) — shows relative depth and speed of recovery
          </Typography>
          <Box sx={{ height: 320 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overlayData} margin={{ top: 10, right: 20, bottom: 0, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis
                  dataKey="quarter"
                  tick={TICK_STYLE}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v === 0 ? 'Start' : v > 0 ? `+${v}Q` : `${v}Q`)}
                />
                <YAxis
                  tick={TICK_STYLE}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v.toFixed(0)}`}
                  domain={['auto', 'auto']}
                  width={40}
                />
                <Tooltip content={<OverlayTooltip />} />
                <Legend
                  wrapperStyle={{ paddingTop: 8 }}
                  formatter={(value) => (
                    <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>{value}</span>
                  )}
                />
                <ReferenceLine y={100} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 3" />
                <ReferenceLine x={0} stroke="rgba(255,255,255,0.15)" strokeDasharray="4 3" />
                {recessionLabels.map((label) => (
                  <Line
                    key={label}
                    type="monotone"
                    dataKey={label}
                    name={label}
                    stroke={RECESSION_COLORS[label] ?? '#888'}
                    strokeWidth={2}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </Box>
      </Collapse>
    </Box>
  )
}
