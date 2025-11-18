import { useEffect, useState } from 'react';
import { Box, Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material';
import { fetchWards, fetchWardDetail } from '../../api/wardsApi';
import type { WardDetail, WardSummary } from '../../types/wards';

export const WardsPage = () => {
  const [wards, setWards] = useState<WardSummary[]>([]);
  const [selectedWard, setSelectedWard] = useState<WardDetail | null>(null);

  useEffect(() => {
    fetchWards().then(setWards);
  }, []);

  useEffect(() => {
    if (wards.length > 0) {
      fetchWardDetail(wards[0].ward_id).then(setSelectedWard);
    }
  }, [wards]);

  const handleWardClick = async (wardId: string) => {
    const detail = await fetchWardDetail(wardId);
    setSelectedWard(detail);
  };

  return (
    <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: 'repeat(4, 1fr)' }} gap={3}>
      {wards.map((ward) => (
        <Card
          key={ward.ward_id}
          onClick={() => handleWardClick(ward.ward_id)}
          sx={{
            cursor: 'pointer',
            border: selectedWard?.ward.ward_id === ward.ward_id ? '2px solid #1C6DD0' : 'none',
          }}
        >
          <CardContent>
            <Typography variant="h6">{ward.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {ward.occupancy}/{ward.capacity} occupied
            </Typography>
            <LinearProgress
              value={(ward.occupancy / ward.capacity) * 100}
              variant="determinate"
              sx={{ my: 2, height: 8, borderRadius: 5 }}
            />
            <Typography variant="body2">Avg EWS: {ward.avg_ews?.toFixed(1) ?? '--'}</Typography>
            <Typography variant="body2">High risk: {ward.high_risk_patients}</Typography>
          </CardContent>
        </Card>
      ))}

      {selectedWard && (
        <Box gridColumn="1 / -1">
          <Card>
            <CardContent>
              <Typography variant="h6" mb={2}>
                {selectedWard.ward.name} – Patients
              </Typography>
              <Stack spacing={1}>
                {selectedWard.patients.map((patientId) => (
                  <Box key={patientId} p={2} borderRadius={2} bgcolor="#F8FAFF">
                    <Typography fontWeight={600}>{patientId}</Typography>
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  );
};
