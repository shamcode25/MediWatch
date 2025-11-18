import type { TimeSeriesPoint } from './common';

export interface KpiCard {
  label: string;
  value: number;
  change_pct: number;
  trend: 'up' | 'down';
}

export interface WardSummary {
  ward_id: string;
  name: string;
  capacity: number;
  occupancy: number;
  avg_ews?: number;
  high_risk_patients: number;
}

export interface DashboardTrends {
  ews: TimeSeriesPoint[];
  alerts: TimeSeriesPoint[];
}
