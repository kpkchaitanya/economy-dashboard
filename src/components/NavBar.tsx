import { AppBar, Toolbar, Typography, Box, Button } from '@mui/material'
import { BarChart } from '@mui/icons-material'
import { Link, useLocation } from 'react-router-dom'

export function NavBar() {
  const location = useLocation()

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        bgcolor: '#0d0d14',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <Toolbar sx={{ gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 4 }}>
          <BarChart sx={{ color: '#3b82f6', fontSize: 26 }} />
          <Typography
            variant="h6"
            sx={{ color: '#fff', fontWeight: 700, fontSize: 16, letterSpacing: 0.3 }}
          >
            US Economy Dashboard
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            component={Link}
            to="/"
            sx={{
              color: location.pathname === '/' ? '#3b82f6' : 'rgba(255,255,255,0.6)',
              textTransform: 'none',
              fontWeight: location.pathname === '/' ? 600 : 400,
              fontSize: 14,
              '&:hover': { color: '#fff', bgcolor: 'transparent' },
            }}
          >
            Dashboard
          </Button>
          <Button
            component={Link}
            to="/explore"
            sx={{
              color: location.pathname === '/explore' ? '#3b82f6' : 'rgba(255,255,255,0.6)',
              textTransform: 'none',
              fontWeight: location.pathname === '/explore' ? 600 : 400,
              fontSize: 14,
              '&:hover': { color: '#fff', bgcolor: 'transparent' },
            }}
          >
            Explore
          </Button>
        </Box>
      </Toolbar>
    </AppBar>
  )
}
