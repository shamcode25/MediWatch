from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import schemas
from ..deps import get_db
from ..models import Patient, VitalsLatest

router = APIRouter(prefix="/api/monitor", tags=["monitor"])


@router.get("/patients", response_model=list[schemas.MonitorPatient])
def monitor_patients(
    ward: str | None = Query(default=None),
    risk: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    stmt = (
        select(
            Patient.patient_id,
            Patient.full_name,
            Patient.ward_id,
            Patient.bed_id,
            VitalsLatest.timestamp,
            VitalsLatest.heart_rate,
            VitalsLatest.spo2,
            VitalsLatest.resp_rate,
            VitalsLatest.systolic_bp,
            VitalsLatest.diastolic_bp,
            VitalsLatest.temperature,
            VitalsLatest.ews,
            VitalsLatest.risk_tier,
        )
        .join(VitalsLatest, VitalsLatest.patient_id == Patient.patient_id)
    )
    if ward:
        stmt = stmt.where(Patient.ward_id == ward)
    if risk:
        stmt = stmt.where(VitalsLatest.risk_tier == risk)
    rows = db.execute(stmt).all()
    return [
        schemas.MonitorPatient(
            patient_id=row.patient_id,
            full_name=row.full_name,
            ward_id=row.ward_id,
            bed_id=row.bed_id,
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
