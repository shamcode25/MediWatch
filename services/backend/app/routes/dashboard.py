from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import schemas
from ..deps import get_db
from ..models import Alert, Patient, VitalsLatest, Ward

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/kpis", response_model=list[schemas.KpiCard])
def dashboard_kpis(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    day_ago = now - timedelta(hours=24)
    patients_count = db.execute(select(func.count(Patient.patient_id))).scalar() or 0
    high_risk = (
        db.execute(
            select(func.count())
            .select_from(VitalsLatest)
            .where(VitalsLatest.risk_tier.in_(["HIGH", "CRITICAL"]))
        ).scalar()
        or 0
    )
    alerts_last_day = (
        db.execute(select(func.count()).select_from(Alert).where(Alert.timestamp >= day_ago)).scalar()
        or 0
    )
    avg_ews = db.execute(select(func.avg(VitalsLatest.ews))).scalar() or 0
    return [
        schemas.KpiCard(label="Patients Monitored", value=float(patients_count), change_pct=0.0, trend="up"),
        schemas.KpiCard(label="High-Risk Patients", value=float(high_risk), change_pct=0.0, trend="up"),
        schemas.KpiCard(label="Alerts (24h)", value=float(alerts_last_day), change_pct=0.0, trend="up"),
        schemas.KpiCard(label="Average EWS", value=float(avg_ews), change_pct=0.0, trend="up"),
    ]


@router.get("/trends", response_model=schemas.DashboardTrends)
def dashboard_trends(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    start = now - timedelta(hours=24)
    ews_bucket = func.date_trunc("hour", VitalsLatest.timestamp).label("bucket")
    ews_rows = (
        db.execute(
            select(ews_bucket, func.avg(VitalsLatest.ews))
            .where(VitalsLatest.timestamp >= start)
            .group_by(ews_bucket)
            .order_by(ews_bucket)
        ).all()
    )
    alert_bucket = func.date_trunc("hour", Alert.timestamp).label("bucket")
    alert_rows = (
        db.execute(
            select(alert_bucket, func.count())
            .where(Alert.timestamp >= start)
            .group_by(alert_bucket)
            .order_by(alert_bucket)
        ).all()
    )
    ews_points = [schemas.TrendPoint(timestamp=row.bucket, value=float(row[1] or 0)) for row in ews_rows]
    alert_points = [schemas.TrendPoint(timestamp=row.bucket, value=float(row[1] or 0)) for row in alert_rows]
    return schemas.DashboardTrends(ews=ews_points, alerts=alert_points)


@router.get("/wards", response_model=list[schemas.WardSummary])
def dashboard_wards(db: Session = Depends(get_db)):
    ward_rows = db.execute(select(Ward)).scalars().all()
    results: list[schemas.WardSummary] = []
    for ward in ward_rows:
        occupancy = (
            db.execute(select(func.count()).select_from(Patient).where(Patient.ward_id == ward.ward_id)).scalar()
            or 0
        )
        high_risk = (
            db.execute(
                select(func.count())
                .select_from(VitalsLatest)
                .join(Patient, Patient.patient_id == VitalsLatest.patient_id)
                .where(Patient.ward_id == ward.ward_id)
                .where(VitalsLatest.risk_tier.in_(["HIGH", "CRITICAL"]))
            ).scalar()
            or 0
        )
        avg_ews = (
            db.execute(
                select(func.avg(VitalsLatest.ews))
                .join(Patient, Patient.patient_id == VitalsLatest.patient_id)
                .where(Patient.ward_id == ward.ward_id)
            ).scalar()
            or 0
        )
        results.append(
            schemas.WardSummary(
                ward_id=ward.ward_id,
                name=ward.name,
                capacity=ward.capacity,
                occupancy=int(occupancy),
                avg_ews=float(avg_ews or 0),
                high_risk_patients=int(high_risk),
            )
        )
    return results
