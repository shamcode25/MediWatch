export type RiskTier = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TimeSeriesPoint {
  timestamp: string;
  value: number;
}

export interface VitalsSnapshot {
  heart_rate?: number;
  spo2?: number;
  resp_rate?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  temperature?: number;
}
