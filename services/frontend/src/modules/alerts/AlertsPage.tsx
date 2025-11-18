import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AlertsTable } from './components/AlertsTable';
import { fetchAlerts } from '../../api/alertsApi';
import type { AlertSummary } from '../../types/alerts';

const riskFilters = ['ALL', 'MEDIUM', 'HIGH', 'CRITICAL'];
const statusFilters = ['ALL', 'OPEN', 'ACK', 'CLOSED'];
const timeRanges = [
  { label: 'Last 1h', hours: 1 },
  { label: 'Last 6h', hours: 6 },
  { label: 'Last 24h', hours: 24 },
  { label: 'Last 7d', hours: 24 * 7 },
];

export const AlertsPage = () => {
  const [alerts, setAlerts] = useState<AlertSummary[]>([]);
  const [risk, setRisk] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [ward, setWard] = useState('');
  const [patientId, setPatientId] = useState('');
  const [range, setRange] = useState(timeRanges[2]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const loadAlerts = async () => {
    try {
      const toTs = new Date();
      const fromTs = new Date(toTs.getTime() - range.hours * 60 * 60 * 1000);
      const response = await fetchAlerts({
        page,
        pageSize: 10,
        riskTier: risk === 'ALL' ? undefined : risk,
        status: status === 'ALL' ? undefined : status,
        ward: ward || undefined,
        patientId: patientId || undefined,
        fromTs: fromTs.toISOString(),
        toTs: toTs.toISOString(),
      });
      setAlerts(response.alerts);
      setTotal(response.total);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Unable to fetch alerts');
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [risk, status, ward, patientId, range, page]);

  const pages = Math.ceil(total / 10) || 1;

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: 'repeat(5, 1fr)' }} gap={2}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Risk Tier
              </Typography>
              <Select fullWidth size="small" value={risk} onChange={(e) => setRisk(e.target.value)}>
                {riskFilters.map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </Select>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Status
              </Typography>
              <Select fullWidth size="small" value={status} onChange={(e) => setStatus(e.target.value)}>
                {statusFilters.map((item) => (
                  <MenuItem key={item} value={item}>
                    {item}
                  </MenuItem>
                ))}
              </Select>
            </Box>
            <Box sx={{ gridColumn: { md: 'span 2' } }}>
              <Typography variant="caption" color="text.secondary">
                Ward
              </Typography>
              <TextField fullWidth size="small" placeholder="Any" value={ward} onChange={(e) => setWard(e.target.value)} />
            </Box>
            <Box sx={{ gridColumn: { md: 'span 2' } }}>
              <Typography variant="caption" color="text.secondary">
                Patient ID
              </Typography>
              <TextField fullWidth size="small" placeholder="P-####" value={patientId} onChange={(e) => setPatientId(e.target.value)} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Time Range
              </Typography>
              <Select
                fullWidth
                size="small"
                value={range.label}
                onChange={(e) => setRange(timeRanges.find((item) => item.label === e.target.value) ?? timeRanges[0])}
              >
                {timeRanges.map((item) => (
                  <MenuItem key={item.label} value={item.label}>
                    {item.label}
                  </MenuItem>
                ))}
              </Select>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Alerts
          </Typography>
          <Box overflow="auto">
            <AlertsTable
              alerts={alerts}
              onView={(id) => navigate(`/alerts/${id}`)}
            />
          </Box>
          <Stack alignItems="flex-end" mt={2}>
            <Pagination count={pages} page={page} onChange={(_, value) => setPage(value)} color="primary" />
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
};
