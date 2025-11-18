import { apiClient } from './client';
import type { RiskTier } from '../types/common';

export interface MonitorPatient {
  patient_id: string;
  full_name: string;
  ward_id: string;
  bed_id?: string;
  timestamp?: string;
  heart_rate?: number;
  spo2?: number;
  resp_rate?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  temperature?: number;
  ews?: number;
  risk_tier?: RiskTier;
}

export const fetchMonitorPatients = async (params?: {
  ward?: string;
  risk?: RiskTier;
}): Promise<MonitorPatient[]> => {
  const { data } = await apiClient.get<MonitorPatient[]>('/monitor/patients', {
    params,
  });
  return data;
};
