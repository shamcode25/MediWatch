import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Box, Card, CardContent, Stack, Tab, Tabs, Typography } from '@mui/material';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fetchPatient, fetchPatientAlerts, fetchPatientVitals } from '../../api/patientsApi';
import type { PatientDetail, PatientAlertSummary, PatientVitalsPoint } from '../../types/patients';
import { RiskChip } from '../../components/RiskChip';

export const PatientDetailPage = () => {
  const { patientId } = useParams();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [vitals, setVitals] = useState<PatientVitalsPoint[]>([]);
  const [alerts, setAlerts] = useState<PatientAlertSummary[]>([]);
  const [tab, setTab] = useState('vitals');

  useEffect(() => {
    if (!patientId) return;
    fetchPatient(patientId).then(setPatient);
    fetchPatientVitals(patientId).then(setVitals);
    fetchPatientAlerts(patientId).then(setAlerts);
  }, [patientId]);

  if (!patient) {
    return null;
  }

  const summary = {
    alerts24h: alerts.filter((alert) => Date.now() - new Date(alert.timestamp).getTime() < 24 * 60 * 60 * 1000).length,
    maxEws: alerts.reduce((max, alert) => Math.max(max, alert.ews ?? 0), 0),
    meanEws: alerts.length ? alerts.reduce((sum, alert) => sum + (alert.ews ?? 0), 0) / alerts.length : 0,
  };

  return (
    <Stack spacing={3}>
      <Card>
        <CardContent>
          <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: 'repeat(3, 1fr)' }} gap={3}>
            <Box>
              <Typography variant="h5">{patient.full_name}</Typography>
              <Typography color="text.secondary">{patient.patient_id}</Typography>
              <Typography mt={1}>Age {patient.age} · {patient.sex}</Typography>
              <Typography>Diagnosis: {patient.primary_diagnosis ?? 'Unknown'}</Typography>
              <Typography>
                Ward {patient.ward_id ?? '--'} · Bed {patient.bed_id ?? '--'}
              </Typography>
              <Typography>
                Admission: {new Date(patient.admission_timestamp).toLocaleDateString()}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Current EWS
              </Typography>
              <Typography variant="h3" fontWeight={600}>
                {patient.ews?.toFixed(1) ?? '--'}
              </Typography>
              <RiskChip tier={patient.risk_tier} />
            </Box>
            <Box>
              <Stack direction="row" spacing={2}>
                <Box>
                  <Typography color="text.secondary">Alerts (24h)</Typography>
                  <Typography variant="h5">{summary.alerts24h}</Typography>
                </Box>
                <Box>
                  <Typography color="text.secondary">Max EWS</Typography>
                  <Typography variant="h5">{summary.maxEws.toFixed(1)}</Typography>
                </Box>
                <Box>
                  <Typography color="text.secondary">Mean EWS</Typography>
                  <Typography variant="h5">{summary.meanEws.toFixed(1)}</Typography>
                </Box>
              </Stack>
            </Box>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Tabs value={tab} onChange={(_, value) => setTab(value)}>
            <Tab label="Vitals" value="vitals" />
            <Tab label="EWS" value="ews" />
          </Tabs>
          <Box height={320}>
            <ResponsiveContainer>
              {tab === 'vitals' ? (
                <LineChart data={vitals}>
                  <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                  <YAxis />
                  <Tooltip labelFormatter={(value) => new Date(value as string).toLocaleString()} />
                  <Line type="monotone" dataKey="heart_rate" name="HR" stroke="#F44336" />
                  <Line type="monotone" dataKey="spo2" name="SpO₂" stroke="#1C6DD0" />
                  <Line type="monotone" dataKey="resp_rate" name="RR" stroke="#4CAF50" />
                </LineChart>
              ) : (
                <LineChart data={vitals}>
                  <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleTimeString()} />
                  <YAxis domain={[0, 10]} />
                  <Tooltip labelFormatter={(value) => new Date(value as string).toLocaleString()} />
                  <Line type="monotone" dataKey="ews" name="EWS" stroke="#FF9800" strokeWidth={3} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </Box>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Alert History
          </Typography>
          <Stack spacing={1}>
            {alerts.map((alert) => (
              <Box key={alert.alert_id} p={2} borderRadius={2} bgcolor="#F4F7FB" display="flex" justifyContent="space-between">
                <Box>
                  <Typography fontWeight={600}>{new Date(alert.timestamp).toLocaleString()}</Typography>
                  <Typography variant="body2">{alert.alert_type ?? 'Alert'}</Typography>
                </Box>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography>EWS {alert.ews?.toFixed(1) ?? '--'}</Typography>
                  <RiskChip tier={alert.risk_tier} />
                  <Typography color="text.secondary">{alert.status}</Typography>
                </Stack>
              </Box>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
};
