import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { fetchMonitorPatients } from '../../api/monitorApi';
import type { MonitorPatient } from '../../api/monitorApi';
import type { RiskTier } from '../../types/common';
import { RiskChip } from '../../components/RiskChip';
import { useAppStore } from '../../store/useAppStore';
import { wsUrl } from '../../api/client';

const wards = ['ALL', 'ICU', 'ER', 'WARD_A', 'WARD_B'];
const risks = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const MonitorPage = () => {
  const [patients, setPatients] = useState<MonitorPatient[]>([]);
  const [wardFilter, setWardFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [realtimeStatus, setRealtimeStatus] = useState<'connected' | 'disconnected'>('disconnected');
  const [error, setError] = useState<string | null>(null);
  const { realtime } = useAppStore();

  const loadPatients = useCallback(async () => {
    try {
      const data = await fetchMonitorPatients({
        ward: wardFilter === 'ALL' ? undefined : wardFilter,
        risk: riskFilter === 'ALL' ? undefined : (riskFilter as RiskTier | undefined),
      });
      setPatients(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Unable to load patient monitor');
    }
  }, [riskFilter, wardFilter]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!realtime) {
      setRealtimeStatus('disconnected');
      return;
    }
    const socket = new WebSocket(wsUrl);
    socket.onopen = () => setRealtimeStatus('connected');
    socket.onclose = () => setRealtimeStatus('disconnected');
    socket.onmessage = () => {
      loadPatients();
    };
    return () => socket.close();
  }, [loadPatients, realtime]);

  const filteredPatients = useMemo(() => {
    if (!search) return patients;
    const query = search.toLowerCase();
    return patients.filter(
      (p) =>
        p.patient_id.toLowerCase().includes(query) ||
        (p.full_name ?? '').toLowerCase().includes(query)
    );
  }, [patients, search]);

  const formatNumber = (value?: number, suffix = '') =>
    typeof value === 'number' ? `${value}${suffix}` : '--';

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: 'repeat(4, 1fr)' }} gap={2}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Ward
              </Typography>
              <Select fullWidth size="small" value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
                {wards.map((ward) => (
                  <MenuItem key={ward} value={ward}>
                    {ward}
                  </MenuItem>
                ))}
              </Select>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Risk Tier
              </Typography>
              <Select fullWidth size="small" value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
                {risks.map((risk) => (
                  <MenuItem key={risk} value={risk}>
                    {risk}
                  </MenuItem>
                ))}
              </Select>
            </Box>
            <Box sx={{ gridColumn: { md: 'span 2' } }}>
              <Typography variant="caption" color="text.secondary">
                Patient Search
              </Typography>
              <TextField fullWidth size="small" placeholder="Search by patient ID or name" value={search} onChange={(e) => setSearch(e.target.value)} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Real-time Status
              </Typography>
              <Chip label={realtimeStatus === 'connected' ? 'Live' : 'Paused'} color={realtimeStatus === 'connected' ? 'success' : 'default'} />
            </Box>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error">{error}</Alert>}

      <Card>
        <CardContent>
          <Box overflow="auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Patient</TableCell>
                  <TableCell>Ward / Bed</TableCell>
                  <TableCell>Vitals</TableCell>
                  <TableCell align="right">EWS</TableCell>
                  <TableCell>Risk</TableCell>
                  <TableCell>Last Updated</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredPatients.map((patient) => (
                  <TableRow key={patient.patient_id} hover>
                    <TableCell>
                      <Typography fontWeight={600}>{patient.patient_id}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {patient.full_name ?? '--'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography>{patient.ward_id}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {patient.bed_id ?? '--'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        HR {formatNumber(patient.heart_rate)} · SpO₂ {formatNumber(patient.spo2, '%')} · RR {formatNumber(patient.resp_rate)}
                      </Typography>
                      <Typography variant="body2">
                        BP {formatNumber(patient.systolic_bp)}/{formatNumber(patient.diastolic_bp)} · Temp {formatNumber(patient.temperature, '°C')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography fontWeight={600}>{patient.ews?.toFixed(1) ?? '--'}</Typography>
                    </TableCell>
                    <TableCell>{patient.risk_tier ? <RiskChip tier={patient.risk_tier} /> : '--'}</TableCell>
                    <TableCell>{patient.timestamp ? new Date(patient.timestamp).toLocaleTimeString() : '--'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
};
