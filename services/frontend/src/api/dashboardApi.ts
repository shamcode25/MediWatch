import { apiClient } from './client';
import type { KpiCard, DashboardTrends, WardSummary } from '../types/dashboard';

export const fetchDashboardKpis = async (): Promise<KpiCard[]> => {
  const { data } = await apiClient.get<KpiCard[]>('/dashboard/kpis');
  return data;
};

export const fetchDashboardTrends = async (): Promise<DashboardTrends> => {
  const { data } = await apiClient.get<DashboardTrends>('/dashboard/trends');
  return data;
};

export const fetchDashboardWards = async (): Promise<WardSummary[]> => {
  const { data } = await apiClient.get<WardSummary[]>('/dashboard/wards');
  return data;
};
