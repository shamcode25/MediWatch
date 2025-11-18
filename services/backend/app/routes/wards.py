from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import schemas
from ..deps import get_db
from ..models import Patient, Ward

router = APIRouter(prefix="/api/wards", tags=["wards"])


@router.get("", response_model=list[schemas.WardSummary])
def list_wards(db: Session = Depends(get_db)):
    wards = db.execute(select(Ward)).scalars().all()
    payload = []
    for ward in wards:
        occupancy = db.execute(select(Patient).where(Patient.ward_id == ward.ward_id)).scalars().all()
        payload.append(
            schemas.WardSummary(
                ward_id=ward.ward_id,
                name=ward.name,
                capacity=ward.capacity,
                occupancy=len(occupancy),
                avg_ews=None,
                high_risk_patients=0,
            )
        )
    return payload


@router.get("/{ward_id}")
def ward_detail(ward_id: str, db: Session = Depends(get_db)):
    ward = db.get(Ward, ward_id)
    if not ward:
        raise HTTPException(status_code=404, detail="Ward not found")
    patients = db.execute(select(Patient).where(Patient.ward_id == ward_id)).scalars().all()
    return {
        "ward": ward,
        "patients": [p.patient_id for p in patients],
    }
