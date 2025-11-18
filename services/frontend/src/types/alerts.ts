import type { RiskTier } from './common';

export interface AlertSummary {
  alert_id: string;
  timestamp: string;
  patient_id: string;
  ward_id?: string;
  bed_id?: string;
  ews?: number;
  risk_tier?: RiskTier;
  alert_type?: string;
  message?: string;
  status: string;
}

export interface AlertDetail extends AlertSummary {
  patient_name?: string;
}
