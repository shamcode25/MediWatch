import { Button, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import type { AlertSummary } from '../../../types/alerts';
import { RiskChip } from '../../../components/RiskChip';

interface Props {
  alerts: AlertSummary[];
  onView: (alertId: string) => void;
}

export const AlertsTable = ({ alerts, onView }: Props) => {
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>Alert ID</TableCell>
          <TableCell>Timestamp</TableCell>
          <TableCell>Patient</TableCell>
          <TableCell>Ward / Bed</TableCell>
          <TableCell align="right">EWS</TableCell>
          <TableCell>Risk</TableCell>
          <TableCell>Status</TableCell>
          <TableCell>Type</TableCell>
          <TableCell align="right">Action</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {alerts.map((alert) => (
          <TableRow key={alert.alert_id} hover>
            <TableCell>
              <Typography fontWeight={600}>{alert.alert_id}</Typography>
            </TableCell>
            <TableCell>{new Date(alert.timestamp).toLocaleString()}</TableCell>
            <TableCell>{alert.patient_id}</TableCell>
            <TableCell>
              {alert.ward_id ?? '--'} · {alert.bed_id ?? '--'}
            </TableCell>
            <TableCell align="right">
              <Typography fontWeight={600}>{alert.ews?.toFixed(1) ?? '--'}</Typography>
            </TableCell>
            <TableCell>{alert.risk_tier ? <RiskChip tier={alert.risk_tier} /> : '--'}</TableCell>
            <TableCell>{alert.status}</TableCell>
            <TableCell>{alert.alert_type ?? '--'}</TableCell>
            <TableCell align="right">
              <Button size="small" onClick={() => onView(alert.alert_id)}>
                View
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
