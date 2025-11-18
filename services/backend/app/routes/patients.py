from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import schemas
from ..deps import get_db
from ..models import Alert, Patient, PatientVitals, VitalsLatest

router = APIRouter(prefix="/api/patients", tags=["patients"])


@router.get("", response_model=schemas.PatientListResponse)
def list_patients(limit: int = Query(default=50), db: Session = Depends(get_db)):
    rows = db.execute(select(Patient).limit(limit)).scalars().all()
    patients = []
    for patient in rows:
        vitals = db.execute(
            select(VitalsLatest).where(VitalsLatest.patient_id == patient.patient_id)
        ).scalar_one_or_none()
        patients.append(
            schemas.PatientDetail(
                patient_id=patient.patient_id,
                full_name=patient.full_name,
                age=patient.age,
                sex=patient.sex,
                primary_diagnosis=patient.primary_diagnosis,
                risk_group=patient.risk_group,
                ward_id=patient.ward_id,
                bed_id=patient.bed_id,
                admission_timestamp=patient.admission_timestamp,
                ews=vitals.ews if vitals else None,
                risk_tier=vitals.risk_tier if vitals else None,
            )
        )
    return schemas.PatientListResponse(patients=patients)


@router.get("/{patient_id}", response_model=schemas.PatientDetail)
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    patient = db.get(Patient, patient_id)
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    vitals = db.execute(select(VitalsLatest).where(VitalsLatest.patient_id == patient_id)).scalar_one_or_none()
    return schemas.PatientDetail(
        patient_id=patient.patient_id,
        full_name=patient.full_name,
        age=patient.age,
        sex=patient.sex,
        primary_diagnosis=patient.primary_diagnosis,
        risk_group=patient.risk_group,
        ward_id=patient.ward_id,
        bed_id=patient.bed_id,
        admission_timestamp=patient.admission_timestamp,
        ews=vitals.ews if vitals else None,
        risk_tier=vitals.risk_tier if vitals else None,
    )


@router.get("/{patient_id}/vitals", response_model=list[schemas.PatientVitalsPoint])
def patient_vitals(patient_id: str, limit: int = Query(default=200), db: Session = Depends(get_db)):
    rows = db.execute(
        select(PatientVitals)
        .where(PatientVitals.patient_id == patient_id)
        .order_by(PatientVitals.timestamp.desc())
        .limit(limit)
    ).scalars()
    return [
        schemas.PatientVitalsPoint(
            timestamp=row.timestamp,
            heart_rate=row.heart_rate,
            spo2=row.spo2,
            resp_rate=row.resp_rate,
            systolic_bp=row.systolic_bp,
            diastolic_bp=row.diastolic_bp,
            temperature=row.temperature,
            ews=row.ews,
            risk_tier=row.risk_tier,
        )
        for row in rows
    ]


@router.get("/{patient_id}/alerts", response_model=list[schemas.AlertSummary])
def patient_alerts(patient_id: str, db: Session = Depends(get_db)):
    rows = db.execute(
        select(Alert).where(Alert.patient_id == patient_id).order_by(Alert.timestamp.desc())
    ).scalars()
    return [
        schemas.AlertSummary(
            alert_id=str(row.alert_id),
            patient_id=row.patient_id,
            timestamp=row.timestamp,
            ward_id=row.ward_id,
            bed_id=row.bed_id,
            ews=row.ews,
            risk_tier=row.risk_tier,
            alert_type=row.alert_type,
            message=row.message,
            status=row.status or "OPEN",
        )
        for row in rows
    ]
