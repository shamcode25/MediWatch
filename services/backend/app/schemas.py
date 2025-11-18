from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel


class WardSummary(BaseModel):
    ward_id: str
    name: str
    capacity: int
    occupancy: int
    avg_ews: Optional[float]
    high_risk_patients: int


class KpiCard(BaseModel):
    label: str
    value: float
    change_pct: float
    trend: str


class TrendPoint(BaseModel):
    timestamp: datetime
    value: float


class DashboardTrends(BaseModel):
    ews: List[TrendPoint]
    alerts: List[TrendPoint]


class DashboardResponse(BaseModel):
    kpis: List[KpiCard]
    trends: DashboardTrends
    wards: List[WardSummary]


class PatientVitalsPoint(BaseModel):
    timestamp: datetime
    heart_rate: Optional[float]
    spo2: Optional[float]
    resp_rate: Optional[float]
    systolic_bp: Optional[float]
    diastolic_bp: Optional[float]
    temperature: Optional[float]
    ews: Optional[float]
    risk_tier: Optional[str]


class MonitorPatient(BaseModel):
    patient_id: str
    full_name: str
    ward_id: str
    bed_id: Optional[str]
    heart_rate: Optional[float]
    spo2: Optional[float]
    resp_rate: Optional[float]
    systolic_bp: Optional[float]
    diastolic_bp: Optional[float]
    temperature: Optional[float]
    ews: Optional[float]
    risk_tier: Optional[str]
    timestamp: Optional[datetime]


class PatientDetail(BaseModel):
    patient_id: str
    full_name: str
    age: int
    sex: str
    primary_diagnosis: Optional[str]
    risk_group: Optional[str]
    ward_id: Optional[str]
    bed_id: Optional[str]
    admission_timestamp: datetime
    ews: Optional[float]
    risk_tier: Optional[str]


class AlertSummary(BaseModel):
    alert_id: str
    patient_id: str
    timestamp: datetime
    ward_id: Optional[str]
    bed_id: Optional[str]
    ews: Optional[float]
    risk_tier: Optional[str]
    alert_type: Optional[str]
    message: Optional[str]
    status: str


class AlertsResponse(BaseModel):
    alerts: List[AlertSummary]
    total: int


class AlertDetailResponse(AlertSummary):
    patient_name: Optional[str]


class PatientListResponse(BaseModel):
    patients: List[PatientDetail]
