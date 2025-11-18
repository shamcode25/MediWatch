import { apiClient } from './client';
import type { TimeSeriesPoint } from '../types/common';

export interface AnalyticsSeries {
  label: string;
  points: TimeSeriesPoint[];
}

export interface AnalyticsResponse {
  series: AnalyticsSeries[];
}

export const fetchAnalyticsOverview = async (): Promise<AnalyticsSeries[]> => {
  const { data } = await apiClient.get<AnalyticsResponse>('/analytics/overview');
  return data.series;
};

export const fetchAnalyticsAlerts = async (): Promise<AnalyticsSeries[]> => {
  const { data } = await apiClient.get<AnalyticsResponse>('/analytics/alerts');
  return data.series;
};
