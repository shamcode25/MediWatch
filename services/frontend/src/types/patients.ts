import type { RiskTier, VitalsSnapshot } from './common';

export interface PatientDetail {
  patient_id: string;
  full_name: string;
  age: number;
  sex: string;
  primary_diagnosis?: string;
  risk_group?: string;
  ward_id?: string;
  bed_id?: string;
  admission_timestamp: string;
  ews?: number;
  risk_tier?: RiskTier;
}

export interface PatientVitalsPoint extends VitalsSnapshot {
  timestamp: string;
  ews?: number;
  risk_tier?: RiskTier;
}

export interface PatientAlertSummary {
  alert_id: string;
  timestamp: string;
  ews?: number;
  risk_tier?: RiskTier;
  alert_type?: string;
  status: string;
}
