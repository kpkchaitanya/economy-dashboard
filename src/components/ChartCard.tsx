import { Box, Typography, IconButton, CircularProgress } from '@mui/material'
import { DownloadOutlined } from '@mui/icons-material'
import { ReactNode, useRef, useState } from 'react'
import { captureAsPng } from '../utils/exportUtils'

interface ChartCardProps {
  title: string
  subtitle?: string
  children: ReactNode
  height?: number
}

export function ChartCard({ title, subtitle, children, height = 320 }: ChartCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    if (!cardRef.current) return
    setExporting(true)
    try {
      const slug = title.toLowerCase().replace(/\s+/g, '-')
      const date = new Date().toISOString().slice(0, 10)
      await captureAsPng(cardRef.current, `${slug}-${date}.png`)
    } finally {
      setExporting(false)
    }
  }

  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

  return (
    <Box
      ref={cardRef}
      sx={{
        bgcolor: '#13131a',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 2,
        p: 3,
        mb: 3,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          mb: 0.5,
        }}
      >
        <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 600 }}>
          {title}
        </Typography>
        <IconButton
          size="small"
          onClick={handleExport}
          disabled={exporting}
          title="Export as PNG"
          sx={{
            color: 'rgba(255,255,255,0.25)',
            mt: -0.5,
            mr: -0.5,
            '&:hover': { color: 'rgba(255,255,255,0.65)', bgcolor: 'transparent' },
          }}
        >
          {exporting ? (
            <CircularProgress size={15} sx={{ color: 'rgba(255,255,255,0.35)' }} />
          ) : (
            <DownloadOutlined sx={{ fontSize: 18 }} />
          )}
        </IconButton>
      </Box>

      {subtitle && (
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)', display: 'block', mb: 2 }}>
          {subtitle}
        </Typography>
      )}

      <Box sx={{ height }}>{children}</Box>

      <Typography
        variant="caption"
        sx={{ color: 'rgba(255,255,255,0.18)', display: 'block', mt: 1.5, fontSize: 10 }}
      >
        Source: FRED (Federal Reserve Economic Data) · {today}
      </Typography>
    </Box>
  )
}
