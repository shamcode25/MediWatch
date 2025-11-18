import { createTheme } from '@mui/material/styles';

const basePalette = {
  primary: {
    main: '#1C6DD0',
    light: '#63A4FF',
    dark: '#0048A2',
    contrastText: '#FFFFFF',
  },
  secondary: {
    main: '#5AD8A6',
    dark: '#1E8E5F',
    light: '#8DF0C8',
    contrastText: '#0C2B1D',
  },
  background: {
    default: '#F4F7FB',
    paper: '#FFFFFF',
  },
  success: {
    main: '#2E7D32',
  },
  warning: {
    main: '#ED6C02',
  },
  error: {
    main: '#D32F2F',
  },
};

export const mediWatchTheme = createTheme({
  palette: basePalette,
  typography: {
    fontFamily: 'Inter, "Helvetica Neue", Arial, sans-serif',
    h4: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          boxShadow: '0 12px 24px rgba(28, 109, 208, 0.08)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 10,
        },
      },
    },
  },
});
