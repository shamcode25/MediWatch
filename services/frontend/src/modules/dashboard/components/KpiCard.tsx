import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { Box, Typography } from '@mui/material';

interface Props {
  label: string;
  value: number;
  changePct: number;
  trend: 'up' | 'down';
}

export const KpiCard = ({ label, value, changePct, trend }: Props) => {
  const TrendIcon = trend === 'up' ? TrendingUpIcon : TrendingDownIcon;
  const trendColor = trend === 'up' ? 'success.main' : 'error.main';

  return (
    <Box
      sx={{
        p: 3,
        borderRadius: 3,
        bgcolor: 'background.paper',
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
      }}
    >
      <Typography variant="body2" color="text.secondary" mb={1}>
        {label}
      </Typography>
      <Typography variant="h4" fontWeight={600}>
        {value.toLocaleString(undefined, { maximumFractionDigits: 1 })}
      </Typography>
      <Box display="flex" alignItems="center" mt={1}>
        <TrendIcon fontSize="small" color={trend === 'up' ? 'success' : 'error'} />
        <Typography sx={{ color: trendColor, ml: 0.5 }} fontWeight={600}>
          {changePct > 0 ? '+' : ''}
          {changePct.toFixed(1)}%
        </Typography>
        <Typography variant="caption" color="text.secondary" ml={0.5}>
          vs prev period
        </Typography>
      </Box>
    </Box>
  );
};
