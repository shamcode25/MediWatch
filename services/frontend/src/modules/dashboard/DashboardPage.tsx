import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchDashboardKpis, fetchDashboardTrends, fetchDashboardWards } from '../../api/dashboardApi';
import { fetchPatients } from '../../api/patientsApi';
import { KpiCard } from './components/KpiCard';
import { RiskChip } from '../../components/RiskChip';
import type { KpiCard as KpiCardType, WardSummary } from '../../types/dashboard';
import type { PatientDetail } from '../../types/patients';

export const DashboardPage = () => {
  const [kpis, setKpis] = useState<KpiCardType[]>([]);
  const [wards, setWards] = useState<WardSummary[]>([]);
  const [trends, setTrends] = useState<{ ews: any[]; alerts: any[] } | null>(null);
  const [highRiskPatients, setHighRiskPatients] = useState<PatientDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [kpiRes, trendRes, wardRes, patientsRes] = await Promise.all([
          fetchDashboardKpis(),
          fetchDashboardTrends(),
          fetchDashboardWards(),
          fetchPatients({ limit: 50 }),
        ]);
        setKpis(kpiRes);
        setTrends(trendRes);
        setWards(wardRes);
        setHighRiskPatients(
          patientsRes.filter((patient) => patient.risk_tier === 'HIGH' || patient.risk_tier === 'CRITICAL').slice(0, 5)
        );
      } catch (err) {
        console.error(err);
        setError('Unable to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <Stack alignItems="center" justifyContent="center" minHeight="50vh">
        <CircularProgress />
      </Stack>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  return (
    <Stack spacing={4}>
      <Box
        display="grid"
        gridTemplateColumns={{ xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }}
        gap={3}
      >
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} label={kpi.label} value={kpi.value} changePct={kpi.change_pct} trend={kpi.trend} />
        ))}
      </Box>

      <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '2fr 1fr' }} gap={3}>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={2}>
              Early Warning Score vs Alerts
            </Typography>
            {trends && (
              <Box height={320}>
                <ResponsiveContainer>
                  <AreaChart
                    data={trends.ews.map((point, idx) => ({
                      timestamp: point.timestamp,
                      ews: point.value,
                      alerts: trends.alerts[idx]?.value ?? 0,
                    }))}
                  >
                    <defs>
                      <linearGradient id="ewsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1C6DD0" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#1C6DD0" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="ews" stroke="#1C6DD0" fillOpacity={1} fill="url(#ewsGradient)" />
                    <Bar dataKey="alerts" barSize={14} fill="#FF6B6B" />
                  </AreaChart>
                </ResponsiveContainer>
              </Box>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h6" mb={2}>
              Ward Comparison
            </Typography>
            <Box height={320}>
              <ResponsiveContainer>
                <BarChart data={wards}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" hide />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="avg_ews" fill="#1C6DD0" name="Avg EWS" />
                  <Bar dataKey="high_risk_patients" fill="#FF6B6B" name="High Risk" />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            High-Risk Patients
          </Typography>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Patient ID</TableCell>
                <TableCell>Ward</TableCell>
                <TableCell>Bed</TableCell>
                <TableCell align="right">EWS</TableCell>
                <TableCell>Risk</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {highRiskPatients.map((patient) => (
                <TableRow key={patient.patient_id} hover>
                  <TableCell>{patient.patient_id}</TableCell>
                  <TableCell>{patient.ward_id ?? '--'}</TableCell>
                  <TableCell>{patient.bed_id ?? '--'}</TableCell>
                  <TableCell align="right">{patient.ews?.toFixed(1) ?? '--'}</TableCell>
                  <TableCell>
                    <RiskChip tier={patient.risk_tier} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Stack>
  );
};
