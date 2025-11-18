import { useEffect, useState } from 'react';
import { Card, CardContent, Stack, Typography, Box } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { fetchPatients } from '../../api/patientsApi';
import type { PatientDetail } from '../../types/patients';
import { RiskChip } from '../../components/RiskChip';

export const PatientsPage = () => {
  const [patients, setPatients] = useState<PatientDetail[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPatients().then(setPatients);
  }, []);

  return (
    <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: 'repeat(3, 1fr)' }} gap={3}>
      {patients.map((patient) => (
        <Card key={patient.patient_id} onClick={() => navigate(`/patients/${patient.patient_id}`)} sx={{ cursor: 'pointer' }}>
          <CardContent>
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="h6">{patient.full_name}</Typography>
                <RiskChip tier={patient.risk_tier} />
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {patient.patient_id} · {patient.ward_id ?? '--'}
              </Typography>
              <Typography variant="body2">Diagnosis: {patient.primary_diagnosis ?? 'Unknown'}</Typography>
              <Typography variant="body2">EWS: {patient.ews?.toFixed(1) ?? '--'}</Typography>
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
};
