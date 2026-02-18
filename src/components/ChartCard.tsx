import { Box, Typography } from '@mui/material'
import { ReactNode } from 'react'

interface ChartCardProps {
  title: string
  subtitle?: string
  children: ReactNode
  height?: number
}

export function ChartCard({ title, subtitle, children, height = 320 }: ChartCardProps) {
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
      <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      <Box sx={{ height }}>{children}</Box>
    </Box>
  )
}
