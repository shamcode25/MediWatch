from __future__ import annotations

import random
from datetime import datetime, timedelta
from typing import Dict, List

from .schemas import (
    Alert,
    AlertDetail,
    AlertNote,
    AlertRuleContribution,
    AlertTimelinePoint,
    KpiCard,
    MonitorPatient,
    Patient,
    PatientAlertSummary,
    PatientVitalsPoint,
    RiskTier,
    Settings,
    TrendPoint,
    VitalsSnapshot,
    WardDetail,
    WardSummary,
)

random.seed(42)
NOW = datetime.utcnow()

WARD_DEFINITIONS = [
    {"ward_id": "ICU", "name": "Intensive Care Unit", "capacity": 20},
    {"ward_id": "ER", "name": "Emergency", "capacity": 15},
    {"ward_id": "A1", "name": "Ward A1", "capacity": 30},
    {"ward_id": "B2", "name": "Ward B2", "capacity": 25},
]

DIAGNOSES = [
    "Sepsis",
    "Pneumonia",
    "Cardiac Arrest",
    "COPD Exacerbation",
    "Post-op Recovery",
    "COVID-19",
]

ALERT_TYPES = [
    "SpO₂ drop + tachycardia",
    "Hypotension",
    "Respiratory distress",
    "Rapid EWS escalation",
    "Arrhythmia",
]


def risk_from_score(score: float) -> RiskTier:
    if score >= 7:
        return RiskTier.CRITICAL
    if score >= 5:
        return RiskTier.HIGH
    if score >= 3:
        return RiskTier.MEDIUM
    return RiskTier.LOW


PATIENTS: List[Patient] = []
PATIENT_VITALS: Dict[str, List[PatientVitalsPoint]] = {}
PATIENT_ALERTS: Dict[str, List[PatientAlertSummary]] = {}
ALERTS: Dict[str, AlertDetail] = {}
ALERT_TIMELINES: Dict[str, List[AlertTimelinePoint]] = {}
ALERT_NOTES: Dict[str, List[AlertNote]] = {}


def _generate_patients():
    for i in range(1, 16):
        ward = random.choice(WARD_DEFINITIONS)
        admission = NOW - timedelta(days=random.randint(1, 14))
        los = (NOW - admission).days
        base_ews = random.uniform(1.2, 7.5)
        patient = Patient(
            patient_id=f"P-{1000 + i}",
            name=f"Patient {i}",
            age=random.randint(22, 88),
            sex=random.choice(["M", "F"]),
            diagnosis=random.choice(DIAGNOSES),
            ward=ward["name"],
            bed=f"{ward['ward_id']}-{random.randint(1, ward['capacity'])}",
            admission_ts=admission,
            length_of_stay_days=los,
            current_ews=round(base_ews, 1),
            risk_tier=risk_from_score(base_ews),
        )
        PATIENTS.append(patient)
        PATIENT_VITALS[patient.patient_id] = _generate_vitals_series(patient.patient_id, base_ews)
        PATIENT_ALERTS[patient.patient_id] = _generate_alerts(patient.patient_id, patient.ward)


def _generate_vitals_series(patient_id: str, base_ews: float) -> List[PatientVitalsPoint]:
    points: List[PatientVitalsPoint] = []
    for idx in range(72):  # last 6 hours, 5-min interval
        ts = NOW - timedelta(minutes=5 * (72 - idx))
        heart_rate = int(random.gauss(85 + base_ews * 3, 8))
        spo2 = int(max(85, min(100, random.gauss(95 - base_ews, 2))))
        respiratory = int(random.gauss(18 + base_ews, 3))
        systolic = int(random.gauss(120 - base_ews * 2, 10))
        diastolic = int(random.gauss(78 - base_ews, 6))
        temp = round(random.gauss(37.0 + base_ews * 0.05, 0.2), 1)
        ews = max(0.5, min(9.5, random.gauss(base_ews, 0.8)))
        points.append(
            PatientVitalsPoint(
                timestamp=ts,
                heart_rate=heart_rate,
                spo2=spo2,
                respiratory_rate=respiratory,
                systolic_bp=systolic,
                diastolic_bp=diastolic,
                temperature_c=temp,
                ews=round(ews, 1),
            )
        )
    return points


def _generate_alerts(patient_id: str, ward_name: str) -> List[PatientAlertSummary]:
    alerts: List[PatientAlertSummary] = []
    for idx in range(random.randint(1, 4)):
        ts = NOW - timedelta(hours=random.randint(1, 48))
        ews = round(random.uniform(3.0, 8.5), 1)
        risk = risk_from_score(ews)
        alert_id = f"AL-{patient_id.split('-')[1]}-{idx}"
        alert_summary = PatientAlertSummary(
            alert_id=alert_id,
            timestamp=ts,
            ews=ews,
            risk_tier=risk,
            alert_type=random.choice(ALERT_TYPES),
            status=random.choice(["OPEN", "ACK", "CLOSED"]),
        )
        alerts.append(alert_summary)
        snapshot = _snapshot_from_points(patient_id)
        rules = _generate_rule_breakdown(snapshot)
        detail = AlertDetail(
            alert_id=alert_id,
            timestamp=ts,
            patient_id=patient_id,
            patient_name=f"Patient {patient_id.split('-')[1]}",
            ward=ward_name,
            bed=f"{ward_name[:2].upper()}-{random.randint(1, 25)}",
            ews=ews,
            risk_tier=risk,
            alert_type=alert_summary.alert_type,
            status=alert_summary.status,
            snapshot=snapshot,
            rules=rules,
        )
        ALERTS[alert_id] = detail
        ALERT_TIMELINES[alert_id] = _generate_alert_timeline()
        ALERT_NOTES[alert_id] = _generate_alert_notes()
    return sorted(alerts, key=lambda a: a.timestamp, reverse=True)


def _snapshot_from_points(patient_id: str) -> VitalsSnapshot:
    point = PATIENT_VITALS[patient_id][-1]
    return VitalsSnapshot(
        heart_rate=point.heart_rate,
        spo2=point.spo2,
        respiratory_rate=point.respiratory_rate,
        systolic_bp=point.systolic_bp,
        diastolic_bp=point.diastolic_bp,
        temperature_c=point.temperature_c,
    )


def _generate_rule_breakdown(snapshot: VitalsSnapshot) -> List[AlertRuleContribution]:
    rules = []
    if snapshot.spo2 < 90:
        rules.append(AlertRuleContribution(rule="SpO₂ < 90%", contribution=3))
    if snapshot.heart_rate > 120:
        rules.append(AlertRuleContribution(rule="HR > 120 bpm", contribution=2))
    if snapshot.respiratory_rate > 28:
        rules.append(AlertRuleContribution(rule="RR > 28", contribution=2))
    if snapshot.temperature_c > 38.5:
        rules.append(AlertRuleContribution(rule="Temp > 38.5°C", contribution=1))
    if not rules:
        rules.append(AlertRuleContribution(rule="Trend escalation", contribution=2))
    return rules


def _generate_alert_timeline() -> List[AlertTimelinePoint]:
    timeline = []
    for idx in range(24):
        ts = NOW - timedelta(minutes=5 * (24 - idx))
        timeline.append(
            AlertTimelinePoint(
                timestamp=ts,
                heart_rate=int(random.gauss(110, 10)),
                spo2=int(random.gauss(90, 3)),
                respiratory_rate=int(random.gauss(26, 3)),
                systolic_bp=int(random.gauss(105, 8)),
                diastolic_bp=int(random.gauss(68, 5)),
                temperature_c=round(random.gauss(37.8, 0.3), 1),
                ews=round(random.uniform(4.0, 8.5), 1),
            )
        )
    return timeline


def _generate_alert_notes() -> List[AlertNote]:
    return [
        AlertNote(
            note_id=f"N-{random.randint(1000, 9999)}",
            author=random.choice(["Nurse Blake", "Dr. Chen", "Nurse Patel"]),
            timestamp=NOW - timedelta(minutes=random.randint(5, 120)),
            text=random.choice(
                [
                    "Patient stabilized after oxygen adjustment.",
                    "Preparing for transfer to ICU.",
                    "Consulted respiratory therapist; monitoring closely.",
                ]
            ),
        )
        for _ in range(2)
    ]


_generate_patients()


def get_dashboard_kpis() -> List[KpiCard]:
    patients_monitored = len(PATIENTS)
    high_risk = len([p for p in PATIENTS if p.risk_tier in {RiskTier.HIGH, RiskTier.CRITICAL}])
    alerts_last_day = sum(
        1
        for alerts in PATIENT_ALERTS.values()
        for alert in alerts
        if alert.timestamp > NOW - timedelta(hours=24)
    )
    avg_ews = sum(p.current_ews for p in PATIENTS) / patients_monitored
    return [
        KpiCard(label="Patients Monitored", value=patients_monitored, change_pct=2.4, trend="up"),
        KpiCard(label="High-Risk Patients", value=high_risk, change_pct=-1.2, trend="down"),
        KpiCard(label="Alerts (24h)", value=alerts_last_day, change_pct=5.8, trend="up"),
        KpiCard(label="Avg EWS", value=round(avg_ews, 1), change_pct=0.6, trend="up"),
    ]


def get_dashboard_trends():
    ews = []
    alerts = []
    for idx in range(24):
        ts = NOW - timedelta(hours=24 - idx)
        ews.append(TrendPoint(timestamp=ts, value=round(random.uniform(2.5, 6.5), 2)))
        alerts.append(TrendPoint(timestamp=ts, value=random.randint(2, 12)))
    return ews, alerts


def get_ward_summaries() -> List[WardSummary]:
    summaries: List[WardSummary] = []
    for ward in WARD_DEFINITIONS:
        occupancy = random.randint(int(ward["capacity"] * 0.4), ward["capacity"])
        high_risk = random.randint(1, max(1, int(occupancy * 0.4)))
        summaries.append(
            WardSummary(
                ward_id=ward["ward_id"],
                name=ward["name"],
                capacity=ward["capacity"],
                occupancy=occupancy,
                avg_ews=round(random.uniform(3.0, 6.5), 1),
                high_risk_patients=high_risk,
                alerts_24h=random.randint(5, 35),
            )
        )
    return summaries


def get_monitor_patients() -> List[MonitorPatient]:
    patients: List[MonitorPatient] = []
    for patient in PATIENTS:
        snapshot = PATIENT_VITALS[patient.patient_id][-1]
        patients.append(
            MonitorPatient(
                patient_id=patient.patient_id,
                name=patient.name,
                ward=patient.ward,
                bed=patient.bed,
                risk_tier=patient.risk_tier,
                ews=patient.current_ews,
                vitals=VitalsSnapshot(
                    heart_rate=snapshot.heart_rate,
                    spo2=snapshot.spo2,
                    respiratory_rate=snapshot.respiratory_rate,
                    systolic_bp=snapshot.systolic_bp,
                    diastolic_bp=snapshot.diastolic_bp,
                    temperature_c=snapshot.temperature_c,
                ),
                last_updated=NOW - timedelta(seconds=random.randint(5, 120)),
            )
        )
    return patients


def get_patients(filter_risk: str | None = None) -> List[Patient]:
    if not filter_risk:
        return PATIENTS
    risk = RiskTier(filter_risk)
    return [p for p in PATIENTS if p.risk_tier == risk]


def get_patient(patient_id: str) -> Patient | None:
    return next((p for p in PATIENTS if p.patient_id == patient_id), None)


def get_patient_vitals(patient_id: str) -> List[PatientVitalsPoint]:
    return PATIENT_VITALS.get(patient_id, [])


def get_patient_alerts(patient_id: str) -> List[PatientAlertSummary]:
    return PATIENT_ALERTS.get(patient_id, [])


def get_alerts() -> List[AlertDetail]:
    return sorted(ALERTS.values(), key=lambda a: a.timestamp, reverse=True)


def get_alert(alert_id: str) -> AlertDetail | None:
    return ALERTS.get(alert_id)


def get_alert_timeline(alert_id: str) -> List[AlertTimelinePoint]:
    return ALERT_TIMELINES.get(alert_id, [])


def get_alert_notes(alert_id: str) -> List[AlertNote]:
    return ALERT_NOTES.get(alert_id, [])


def add_alert_note(alert_id: str, author: str, text: str) -> AlertNote:
    note = AlertNote(note_id=f"N-{random.randint(1000, 9999)}", author=author, timestamp=datetime.utcnow(), text=text)
    ALERT_NOTES.setdefault(alert_id, []).append(note)
    return note


def update_alert_status(alert_id: str, status: str) -> AlertDetail | None:
    alert = ALERTS.get(alert_id)
    if not alert:
        return None
    updated = alert.model_copy(update={"status": status})
    ALERTS[alert_id] = updated
    return updated


def get_ward_detail(ward_id: str) -> WardDetail | None:
    ward_def = next((w for w in WARD_DEFINITIONS if w["ward_id"] == ward_id), None)
    if not ward_def:
        return None
    patients = [mp for mp in get_monitor_patients() if mp.ward.startswith(ward_def["name"]) or ward_def["name"] in mp.ward]
    return WardDetail(
        ward_id=ward_id,
        name=ward_def["name"],
        capacity=ward_def["capacity"],
        occupancy=len(patients),
        avg_ews=round(random.uniform(2.5, 6.0), 1),
        high_risk_patients=len([p for p in patients if p.risk_tier in {RiskTier.HIGH, RiskTier.CRITICAL}]),
        alerts_24h=random.randint(3, 15),
        patients=patients,
    )


def get_analytics_series() -> List[TrendPoint]:
    return [
        TrendPoint(timestamp=NOW - timedelta(days=idx), value=random.uniform(20, 60))
        for idx in range(14, -1, -1)
    ]

SETTINGS_DATA = Settings(
    realtime_enabled=True,
    critical_alert_sound=True,
    theme="light",
    default_ward="ALL",
    default_time_range="24h",
)
