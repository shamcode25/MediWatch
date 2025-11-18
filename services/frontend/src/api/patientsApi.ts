import { apiClient } from './client';
import type { PatientDetail, PatientAlertSummary, PatientVitalsPoint } from '../types/patients';

export const fetchPatients = async (params?: {
  limit?: number;
}): Promise<PatientDetail[]> => {
  const { data } = await apiClient.get<{ patients: PatientDetail[] }>('/patients', { params });
  return data.patients;
};

export const fetchPatient = async (patientId: string): Promise<PatientDetail> => {
  const { data } = await apiClient.get<PatientDetail>(`/patients/${patientId}`);
  return data;
};

export const fetchPatientVitals = async (patientId: string): Promise<PatientVitalsPoint[]> => {
  const { data } = await apiClient.get<PatientVitalsPoint[]>(`/patients/${patientId}/vitals`);
  return data;
};

export const fetchPatientAlerts = async (patientId: string): Promise<PatientAlertSummary[]> => {
  const { data } = await apiClient.get<PatientAlertSummary[]>(`/patients/${patientId}/alerts`);
  return data;
};
