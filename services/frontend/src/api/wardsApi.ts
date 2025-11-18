import { apiClient } from './client';
import type { WardDetail, WardSummary } from '../types/wards';

export const fetchWards = async (): Promise<WardSummary[]> => {
  const { data } = await apiClient.get<WardSummary[]>('/wards');
  return data;
};

export const fetchWardDetail = async (wardId: string): Promise<WardDetail> => {
  const { data } = await apiClient.get<WardDetail>(`/wards/${wardId}`);
  return data;
};
