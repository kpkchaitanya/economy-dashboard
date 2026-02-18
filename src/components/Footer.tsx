import { Box, Typography } from '@mui/material'

export function Footer() {
  return (
    <Box
      component="footer"
      sx={{
        mt: 6,
        py: 3,
        px: 3,
        borderTop: '1px solid rgba(255,255,255,0.06)',
        textAlign: 'center',
      }}
    >
      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.3)', fontSize: 11 }}>
        Data: Federal Reserve Economic Data (FRED), Federal Reserve Bank of St. Louis
        &nbsp;·&nbsp;
        <a
          href="https://fred.stlouisfed.org"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'rgba(255,255,255,0.4)', textDecoration: 'none' }}
        >
          fred.stlouisfed.org
        </a>
      </Typography>
    </Box>
  )
}
