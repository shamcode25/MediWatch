import { apiClient } from './client';
import type { AlertDetail, AlertSummary } from '../types/alerts';

export interface AlertFilters {
  page?: number;
  pageSize?: number;
  riskTier?: string;
  status?: string;
  ward?: string;
  patientId?: string;
  fromTs?: string;
  toTs?: string;
}

export const fetchAlerts = async (filters: AlertFilters = {}): Promise<{
  alerts: AlertSummary[];
  total: number;
}> => {
  const { data } = await apiClient.get<{ alerts: AlertSummary[]; total: number }>('/alerts', {
    params: filters,
  });
  return data;
};

export const fetchAlertDetail = async (alertId: string): Promise<AlertDetail> => {
  const { data } = await apiClient.get<AlertDetail>(`/alerts/${alertId}`);
  return data;
};

export const updateAlertStatus = async (alertId: string, status: string) => {
  const { data } = await apiClient.post<{ status: string }>(`/alerts/${alertId}/status`, { status });
  return data;
};
