import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { fetchAlertDetail, updateAlertStatus } from '../../api/alertsApi';
import type { AlertDetail } from '../../types/alerts';
import { RiskChip } from '../../components/RiskChip';

export const AlertDetailPage = () => {
  const { alertId } = useParams();
  const navigate = useNavigate();
  const [alertDetail, setAlertDetail] = useState<AlertDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!alertId) return;
    try {
      const detail = await fetchAlertDetail(alertId);
      setAlertDetail(detail);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Unable to load alert');
    }
  };

  useEffect(() => {
    loadData();
  }, [alertId]);

  const handleStatus = async (status: string) => {
    if (!alertId) return;
    await updateAlertStatus(alertId, status);
    loadData();
  };

  if (!alertId) {
    return null;
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!alertDetail) {
    return null;
  }

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Box>
          <Typography variant="h4" fontWeight={600}>
            Alert {alertDetail.alert_id}
          </Typography>
          <Typography color="text.secondary">
            {new Date(alertDetail.timestamp).toLocaleString()} · {alertDetail.alert_type ?? 'ALERT'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center">
          <RiskChip tier={alertDetail.risk_tier} />
          <Button onClick={() => navigate(`/patients/${alertDetail.patient_id}`)}>Go to Patient</Button>
          <Button variant="outlined" onClick={() => handleStatus('ACK')}>
            Acknowledge
          </Button>
          <Button variant="contained" onClick={() => handleStatus('CLOSED')}>
            Close
          </Button>
        </Stack>
      </Stack>

      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Details
          </Typography>
          <Stack spacing={1}>
            <Typography>Patient: {alertDetail.patient_name ?? alertDetail.patient_id}</Typography>
            <Typography>Ward / Bed: {alertDetail.ward_id ?? '--'} · {alertDetail.bed_id ?? '--'}</Typography>
            <Typography>EWS: {alertDetail.ews?.toFixed(1) ?? '--'}</Typography>
            <Typography>Risk Tier: {alertDetail.risk_tier ?? '--'}</Typography>
            <Typography>Status: {alertDetail.status}</Typography>
            <Typography>Message: {alertDetail.message ?? 'N/A'}</Typography>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
};
