import { NavLink } from 'react-router-dom';
import DashboardIcon from '@mui/icons-material/Dashboard';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ApartmentIcon from '@mui/icons-material/Apartment';
import InsightsIcon from '@mui/icons-material/Insights';
import SettingsIcon from '@mui/icons-material/Settings';
import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';

const navItems = [
  { label: 'Dashboard', path: '/', icon: <DashboardIcon fontSize="small" /> },
  { label: 'Patient Monitor', path: '/monitor', icon: <MonitorHeartIcon fontSize="small" /> },
  { label: 'Alerts', path: '/alerts', icon: <WarningAmberIcon fontSize="small" /> },
  { label: 'Wards / ICUs', path: '/wards', icon: <ApartmentIcon fontSize="small" /> },
  { label: 'Analytics', path: '/analytics', icon: <InsightsIcon fontSize="small" /> },
  { label: 'Settings', path: '/settings', icon: <SettingsIcon fontSize="small" /> },
];

export const Sidebar = () => {
  return (
    <Box
      component="aside"
      sx={{
        width: 240,
        backgroundColor: '#0B2447',
        color: 'white',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        p: 2,
      }}
    >
      <Typography variant="h5" fontWeight={600} mb={4}>
        MediWatch
      </Typography>
      <List sx={{ flexGrow: 1 }}>
        {navItems.map((item) => (
          <ListItemButton
            key={item.path}
            component={NavLink}
            to={item.path}
            sx={{
              mb: 1,
              borderRadius: 2,
              '&.active': {
                backgroundColor: 'rgba(255,255,255,0.15)',
              },
            }}
          >
            <ListItemIcon sx={{ color: 'inherit' }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
      <Box>
        <Typography variant="caption" color="rgba(255,255,255,0.6)">
          Real-time patient safety analytics
        </Typography>
      </Box>
    </Box>
  );
};
