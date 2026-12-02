'use client'

import { createTheme } from '@mui/material/styles'

export const adminTheme = createTheme({
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    h4: { fontWeight: 750, letterSpacing: '-.035em' },
    h5: { fontWeight: 750, letterSpacing: '-.025em' },
    h6: { fontWeight: 700 },
    button: { fontWeight: 700, textTransform: 'none' }
  },
  palette: {
    primary: { main: '#007b55' },
    text: { primary: '#1c252e', secondary: '#637381' },
    background: { default: '#f7f9fb', paper: '#fff' },
    divider: '#edf0f2'
  },
  components: {
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' }, outlined: { borderColor: '#edf0f2' } }
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: '1px solid #edf0f2',
          borderRadius: 16,
          boxShadow: '0 4px 24px rgb(145 158 171 / 7%)'
        }
      }
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 9,
          minHeight: 38,
          '&.MuiButton-contained.MuiButton-colorPrimary': {
            backgroundColor: '#1c252e',
            '&:hover': { backgroundColor: '#35414d' }
          }
        }
      }
    },
    MuiTableCell: {
      styleOverrides: {
        head: { backgroundColor: '#f4f6f8', color: '#637381', fontWeight: 700 },
        body: { borderColor: '#edf0f2', paddingTop: 18, paddingBottom: 18 }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 10 }, notchedOutline: { borderColor: '#dbe1e6' } }
    }
  }
})
