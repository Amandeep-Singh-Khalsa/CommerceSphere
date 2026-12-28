import { createTheme } from '@mui/material/styles';
import { motion } from './motion';
import { tokens } from './tokens';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1F5F5B',
      dark: '#164642',
      contrastText: '#ffffff'
    },
    secondary: {
      main: '#C85D3B'
    },
    background: {
      default: tokens.color.canvas,
      paper: tokens.color.surface
    },
    divider: tokens.color.border,
    text: {
      primary: tokens.color.ink,
      secondary: tokens.color.muted
    },
    success: {
      main: '#2E7D32'
    },
    warning: {
      main: '#B7791F'
    },
    error: {
      main: '#B42318'
    }
  },
  typography: {
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: {
      fontSize: '3.5rem',
      fontWeight: 800,
      lineHeight: 1.05,
      '@media (max-width:600px)': { fontSize: '2.25rem' }
    },
    h2: {
      fontSize: '2.25rem',
      fontWeight: 760,
      lineHeight: 1.12,
      '@media (max-width:600px)': { fontSize: '1.65rem' }
    },
    h3: { fontSize: '1.35rem', fontWeight: 720, lineHeight: 1.2 },
    h4: { fontSize: '1.2rem', fontWeight: 760 },
    overline: { fontWeight: 800, letterSpacing: 0, textTransform: 'uppercase' },
    button: { textTransform: 'none', fontWeight: 760 }
  },
  shape: {
    borderRadius: tokens.radius.md
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 42,
          borderRadius: tokens.radius.md,
          transition: motion.transition(['transform', 'box-shadow', 'background-color']),
          '&:hover': {
            transform: 'translateY(-1px)'
          },
          '&:active': {
            transform: 'translateY(0)'
          },
          '&.Mui-focusVisible': {
            outline: '3px solid rgba(31, 95, 91, 0.28)',
            outlineOffset: 2
          }
        },
        contained: {
          boxShadow: tokens.shadow.sm,
          '&:hover': {
            boxShadow: tokens.shadow.md
          }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: tokens.radius.md
        }
      }
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none'
        }
      }
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            transition: motion.transition(['box-shadow', 'border-color', 'background-color']),
            backgroundColor: '#fff',
            '&.Mui-focused': {
              boxShadow: '0 0 0 4px rgba(31, 95, 91, 0.1)'
            }
          }
        }
      }
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: tokens.radius.lg
        }
      }
    }
  }
});
