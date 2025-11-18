from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import schemas
from ..deps import get_db
from ..models import Alert, Patient

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("", response_model=schemas.AlertsResponse)
def list_alerts(
    page: int = 1,
    pageSize: int = 25,
    riskTier: str | None = None,
    status: str | None = None,
    ward: str | None = None,
    patientId: str | None = None,
    fromTs: datetime | None = None,
    toTs: datetime | None = None,
    db: Session = Depends(get_db),
):
    stmt = select(Alert)
    if riskTier:
        stmt = stmt.where(Alert.risk_tier == riskTier)
    if status:
        stmt = stmt.where(Alert.status == status)
    if ward:
        stmt = stmt.where(Alert.ward_id == ward)
    if patientId:
        stmt = stmt.where(Alert.patient_id == patientId)
    if fromTs:
        stmt = stmt.where(Alert.timestamp >= fromTs)
    if toTs:
        stmt = stmt.where(Alert.timestamp <= toTs)
    stmt = stmt.order_by(Alert.timestamp.desc())
    total = db.execute(select(func.count()).select_from(stmt.subquery())).scalar()
    alerts = db.execute(stmt.offset((page - 1) * pageSize).limit(pageSize)).scalars().all()
    payload = [
        schemas.AlertSummary(
            alert_id=str(alert.alert_id),
            patient_id=alert.patient_id,
            timestamp=alert.timestamp,
            ward_id=alert.ward_id,
            bed_id=alert.bed_id,
            ews=alert.ews,
            risk_tier=alert.risk_tier,
            alert_type=alert.alert_type,
            message=alert.message,
            status=alert.status or "OPEN",
        )
        for alert in alerts
    ]
    return schemas.AlertsResponse(alerts=payload, total=total or 0)


@router.get("/{alert_id}", response_model=schemas.AlertDetailResponse)
def get_alert(alert_id: str, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    patient = db.get(Patient, alert.patient_id)
    return schemas.AlertDetailResponse(
        alert_id=str(alert.alert_id),
        patient_id=alert.patient_id,
        timestamp=alert.timestamp,
        ward_id=alert.ward_id,
        bed_id=alert.bed_id,
        ews=alert.ews,
        risk_tier=alert.risk_tier,
        alert_type=alert.alert_type,
        message=alert.message,
        status=alert.status or "OPEN",
        patient_name=patient.full_name if patient else None,
    )


@router.post("/{alert_id}/status")
def update_alert_status(alert_id: str, status: str, db: Session = Depends(get_db)):
    alert = db.get(Alert, alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = status
    db.add(alert)
    db.commit()
    return {"status": "ok"}
