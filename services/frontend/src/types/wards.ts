export interface WardSummary {
  ward_id: string;
  name: string;
  capacity: number;
  occupancy: number;
  avg_ews?: number;
  high_risk_patients: number;
}

export interface WardDetail {
  ward: WardSummary;
  patients: string[];
}
