import { useEffect, useState } from 'react';
import { Card, CardContent, Typography, Box } from '@mui/material';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend, Area, AreaChart } from 'recharts';
import { fetchAnalyticsOverview, fetchAnalyticsAlerts } from '../../api/analyticsApi';
import type { AnalyticsSeries } from '../../api/analyticsApi';

export const AnalyticsPage = () => {
  const [overview, setOverview] = useState<AnalyticsSeries[]>([]);
  const [alertsSeries, setAlertsSeries] = useState<AnalyticsSeries[]>([]);

  useEffect(() => {
    fetchAnalyticsOverview().then(setOverview);
    fetchAnalyticsAlerts().then(setAlertsSeries);
  }, []);

  const overviewData =
    overview.length > 0
      ? overview[0].points.map((point, idx) => {
          const entry: Record<string, number | string> = { timestamp: point.timestamp };
          overview.forEach((series) => {
            entry[series.label] = series.points[idx]?.value ?? 0;
          });
          return entry;
        })
      : [];

  const alertData =
    alertsSeries.length > 0
      ? alertsSeries[0].points.map((point, idx) => {
          const entry: Record<string, number | string> = { timestamp: point.timestamp };
          alertsSeries.forEach((series) => {
            entry[series.label] = series.points[idx]?.value ?? 0;
          });
          return entry;
        })
      : [];

  return (
    <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '1fr 1fr' }} gap={3}>
      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Admissions, Discharges & Alerts
          </Typography>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={overviewData}>
              <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
              <YAxis />
              <Tooltip labelFormatter={(value) => new Date(value as string).toLocaleDateString()} />
              <Legend />
              {overview.map((series, idx) => (
                <Line
                  key={series.label}
                  type="monotone"
                  dataKey={series.label}
                  name={series.label}
                  strokeWidth={2}
                  stroke={['#1C6DD0', '#5AD8A6', '#FF6B6B'][idx % 3]}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography variant="h6" mb={2}>
            Alerts per Day
          </Typography>
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={alertData}>
              <XAxis dataKey="timestamp" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
              <YAxis />
              <Tooltip labelFormatter={(value) => new Date(value as string).toLocaleDateString()} />
              <Legend />
              {alertsSeries.map((series, idx) => (
                <Area
                  key={series.label}
                  type="monotone"
                  dataKey={series.label}
                  name={series.label}
                  strokeWidth={2}
                  fillOpacity={0.2}
                  stroke={['#1C6DD0', '#FF6B6B', '#5AD8A6', '#FFC107'][idx % 4]}
                  fill={['rgba(28,109,208,0.2)', 'rgba(255,107,107,0.2)', 'rgba(90,216,166,0.2)', 'rgba(255,193,7,0.2)'][idx % 4]}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </Box>
  );
};
