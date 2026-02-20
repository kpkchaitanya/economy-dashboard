import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Button,
  FormControlLabel,
  Switch,
  Menu,
  MenuItem,
  CircularProgress,
} from '@mui/material'
import { BarChart, KeyboardArrowDown, Download, PictureAsPdf } from '@mui/icons-material'
import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'

interface NavBarProps {
  showEvents: boolean
  onToggleEvents: () => void
  onDownloadReport?: (format: 'png' | 'pdf') => Promise<void>
}

export function NavBar({ showEvents, onToggleEvents, onDownloadReport }: NavBarProps) {
  const location = useLocation()
  const isDashboard = location.pathname === '/'

  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [exporting, setExporting] = useState(false)

  const handleExportClick = async (format: 'png' | 'pdf') => {
    setAnchorEl(null)
    if (!onDownloadReport) return
    setExporting(true)
    try {
      await onDownloadReport(format)
    } finally {
      setExporting(false)
    }
  }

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
          <Button
            component={Link}
            to="/personal"
            sx={{
              color: location.pathname === '/personal' ? '#3b82f6' : 'rgba(255,255,255,0.6)',
              textTransform: 'none',
              fontWeight: location.pathname === '/personal' ? 600 : 400,
              fontSize: 14,
              '&:hover': { color: '#fff', bgcolor: 'transparent' },
            }}
          >
            Personal Impact
          </Button>
        </Box>

        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Download Report — only shown on Dashboard */}
          {isDashboard && (
            <Box>
              <Button
                size="small"
                variant="outlined"
                endIcon={
                  exporting ? (
                    <CircularProgress size={12} sx={{ color: 'inherit' }} />
                  ) : (
                    <KeyboardArrowDown sx={{ fontSize: 16 }} />
                  )
                }
                onClick={(e) => setAnchorEl(e.currentTarget)}
                disabled={exporting}
                sx={{
                  borderColor: 'rgba(255,255,255,0.15)',
                  color: 'rgba(255,255,255,0.55)',
                  textTransform: 'none',
                  fontSize: 12,
                  py: 0.6,
                  '&:hover': {
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: '#fff',
                    bgcolor: 'transparent',
                  },
                  '&.Mui-disabled': {
                    borderColor: 'rgba(255,255,255,0.08)',
                    color: 'rgba(255,255,255,0.3)',
                  },
                }}
              >
                Download Report
              </Button>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
                slotProps={{
                  paper: {
                    sx: {
                      bgcolor: '#1a1a28',
                      border: '1px solid rgba(255,255,255,0.1)',
                      mt: 0.5,
                    },
                  },
                }}
              >
                <MenuItem
                  onClick={() => handleExportClick('png')}
                  sx={{ fontSize: 13, gap: 1.5, color: 'rgba(255,255,255,0.8)' }}
                >
                  <Download sx={{ fontSize: 16, color: '#3b82f6' }} />
                  Export as PNG
                </MenuItem>
                <MenuItem
                  onClick={() => handleExportClick('pdf')}
                  sx={{ fontSize: 13, gap: 1.5, color: 'rgba(255,255,255,0.8)' }}
                >
                  <PictureAsPdf sx={{ fontSize: 16, color: '#ef4444' }} />
                  Export as PDF
                </MenuItem>
              </Menu>
            </Box>
          )}

          <FormControlLabel
            control={
              <Switch
                checked={showEvents}
                onChange={onToggleEvents}
                size="small"
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': { color: '#f59e0b' },
                  '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
                    bgcolor: '#f59e0b',
                  },
                }}
              />
            }
            label={
              <Typography sx={{ fontSize: 12, color: 'rgba(255,255,255,0.55)', userSelect: 'none' }}>
                Historical Events
              </Typography>
            }
          />
        </Box>
      </Toolbar>
    </AppBar>
  )
}
