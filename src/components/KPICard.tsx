import { Box, Typography } from '@mui/material'
import { TrendingUp, TrendingDown, TrendingFlat } from '@mui/icons-material'
import { Sparkline } from './Sparkline'
import { KPICardData } from '../types'

interface KPICardProps {
  kpi: KPICardData
}

export function KPICard({ kpi }: KPICardProps) {
  const trendColor =
    kpi.trend === 'flat'
      ? '#f59e0b'
      : kpi.trendPositive
        ? '#10b981'
        : '#ef4444'

  const TrendIcon =
    kpi.trend === 'up'
      ? TrendingUp
      : kpi.trend === 'down'
        ? TrendingDown
        : TrendingFlat

  return (
    <Box
      sx={{
        bgcolor: '#13131a',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 2,
        p: 2,
        minWidth: 180,
        flex: '1 1 180px',
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
      }}
    >
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', letterSpacing: 0.5, textTransform: 'uppercase', fontSize: 10 }}>
        {kpi.title}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, fontSize: 20, lineHeight: 1 }}>
          {kpi.value}
        </Typography>
        <TrendIcon sx={{ color: trendColor, fontSize: 18 }} />
      </Box>
      <Sparkline data={kpi.sparklineData} color={trendColor} />
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontSize: 10 }}>
        {kpi.description}
      </Typography>
    </Box>
  )
}
