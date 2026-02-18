import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider, createTheme, CssBaseline, Box } from '@mui/material'
import { NavBar } from './components/NavBar'
import { Footer } from './components/Footer'
import { LoadingSkeleton } from './components/LoadingSkeleton'
import { Dashboard } from './pages/Dashboard'
import { Explore } from './pages/Explore'
import { useEconomicData } from './hooks/useEconomicData'
import { Typography } from '@mui/material'

const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#0a0a0f',
      paper: '#13131a',
    },
    primary: { main: '#3b82f6' },
    success: { main: '#10b981' },
    error: { main: '#ef4444' },
    warning: { main: '#f59e0b' },
  },
  typography: {
    fontFamily: '"Inter", "system-ui", "sans-serif"',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          scrollbarWidth: 'thin',
          scrollbarColor: '#333 #0a0a0f',
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        root: {
          backgroundColor: '#1a1a28',
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontSize: 13,
        },
      },
    },
  },
})

function AppContent() {
  const { data, loading, error } = useEconomicData()

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        <LoadingSkeleton />
      </Box>
    )
  }

  if (error || !data) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" variant="h6">
          Failed to load economic data
        </Typography>
        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.4)', mt: 1 }}>
          {error ?? 'Unknown error'}
        </Typography>
      </Box>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Dashboard data={data} />} />
      <Route path="/explore" element={<Explore data={data} />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <BrowserRouter>
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.default',
          }}
        >
          <NavBar />
          <Box component="main" sx={{ flex: 1 }}>
            <AppContent />
          </Box>
          <Footer />
        </Box>
      </BrowserRouter>
    </ThemeProvider>
  )
}
