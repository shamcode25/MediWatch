import { apiClient } from './client';
import type { AppSettings } from '../types/settings';

export const fetchSettings = async (): Promise<AppSettings> => {
  const { data } = await apiClient.get<AppSettings>('/settings');
  return data;
};

export const updateSettings = async (payload: AppSettings): Promise<AppSettings> => {
  const { data } = await apiClient.post<AppSettings>('/settings', payload);
  return data;
};
