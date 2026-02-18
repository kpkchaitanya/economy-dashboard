import { Box, Skeleton } from '@mui/material'

export function LoadingSkeleton() {
  return (
    <Box sx={{ p: 3 }}>
      {/* KPI row */}
      <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            variant="rounded"
            width={180}
            height={110}
            sx={{ bgcolor: '#1a1a24', flexShrink: 0 }}
          />
        ))}
      </Box>
      {/* Charts */}
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton
          key={i}
          variant="rounded"
          width="100%"
          height={320}
          sx={{ bgcolor: '#1a1a24', mb: 3 }}
        />
      ))}
    </Box>
  )
}
