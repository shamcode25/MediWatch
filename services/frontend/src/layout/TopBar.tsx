import { useLocation } from 'react-router-dom';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ToggleOnIcon from '@mui/icons-material/ToggleOn';
import ToggleOffIcon from '@mui/icons-material/ToggleOff';
import {
  Avatar,
  Box,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { useAppStore } from '../store/useAppStore';
import type { DateRangeOption } from '../store/useAppStore';

const titleMap: Record<string, string> = {
  '/': 'Command Dashboard',
  '/monitor': 'Real-Time Patient Monitor',
  '/alerts': 'Alerts Center',
  '/wards': 'Wards Overview',
  '/analytics': 'Analytics & Trends',
  '/settings': 'Settings',
};

const rangeOptions: DateRangeOption[] = ['1h', '4h', '24h', '7d'];

export const TopBar = () => {
  const location = useLocation();
  const dynamicTitle =
    Object.entries(titleMap).find(([path]) => location.pathname === path || location.pathname.startsWith(`${path}/`))?.[1] ??
    'MediWatch';
  const { dateRange, setDateRange, realtime, toggleRealtime, user } = useAppStore();

  return (
    <Box
      component="header"
      sx={{
        height: 80,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 4,
        borderBottom: '1px solid #E6EAF2',
        backgroundColor: 'white',
      }}
    >
      <Typography variant="h5" fontWeight={600} color="primary.dark">
        {dynamicTitle}
      </Typography>
      <Stack direction="row" spacing={3} alignItems="center">
        <Stack spacing={0.5}>
          <Typography variant="caption" color="text.secondary">
            Date Range
          </Typography>
          <Select
            size="small"
            value={dateRange}
            onChange={(event) => setDateRange(event.target.value as DateRangeOption)}
          >
            {rangeOptions.map((option) => (
              <MenuItem key={option} value={option}>
                Last {option}
              </MenuItem>
            ))}
          </Select>
        </Stack>
        <Stack spacing={0.5} alignItems="center">
          <Typography variant="caption" color="text.secondary">
            Real-time
          </Typography>
          <IconButton onClick={toggleRealtime} color={realtime ? 'primary' : 'default'}>
            {realtime ? <ToggleOnIcon fontSize="large" /> : <ToggleOffIcon fontSize="large" />}
          </IconButton>
        </Stack>
        <IconButton>
          <NotificationsNoneIcon />
        </IconButton>
        <Stack direction="row" spacing={1} alignItems="center">
          <Avatar sx={{ bgcolor: 'primary.main' }}>{user.name[0]}</Avatar>
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {user.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user.role}
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Box>
  );
};
