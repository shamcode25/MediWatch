from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..deps import get_db
from ..models import Alert, PatientVitals

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/overview")
def analytics_overview(db: Session = Depends(get_db)):
    start = datetime.now(timezone.utc) - timedelta(days=14)
    bucket = func.date_trunc("day", PatientVitals.timestamp).label("bucket")
    rows = (
        db.execute(
            select(bucket, func.avg(PatientVitals.ews))
            .where(PatientVitals.timestamp >= start)
            .group_by(bucket)
            .order_by(bucket)
        ).all()
    )
    return {
        "series": [
            {
                "label": "Average EWS",
                "points": [
                    {"timestamp": row.bucket.isoformat(), "value": float(row[1] or 0)}
                    for row in rows
                ],
            }
        ]
    }


@router.get("/alerts")
def analytics_alerts(db: Session = Depends(get_db)):
    start = datetime.now(timezone.utc) - timedelta(days=7)
    bucket = func.date_trunc("day", Alert.timestamp).label("bucket")
    rows = (
        db.execute(
            select(bucket, func.count())
            .where(Alert.timestamp >= start)
            .group_by(bucket)
            .order_by(bucket)
        ).all()
    )
    return {
        "series": [
            {
                "label": "Alerts",
                "points": [
                    {"timestamp": row.bucket.isoformat(), "value": float(row[1] or 0)}
                    for row in rows
                ],
            }
        ]
    }
