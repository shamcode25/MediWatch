from __future__ import annotations

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()


class Ward(Base):
    __tablename__ = "wards"

    ward_id = Column(String, primary_key=True)
    name = Column(String, nullable=False)
    capacity = Column(Integer, nullable=False)
    location = Column(String)


class Patient(Base):
    __tablename__ = "patients"

    patient_id = Column(String, primary_key=True)
    full_name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    sex = Column(String, nullable=False)
    primary_diagnosis = Column(String)
    risk_group = Column(String)
    ward_id = Column(String, ForeignKey("wards.ward_id"))
    bed_id = Column(String)
    admission_timestamp = Column(DateTime(timezone=True))


class VitalsLatest(Base):
    __tablename__ = "vitals_latest"

    patient_id = Column(String, ForeignKey("patients.patient_id"), primary_key=True)
    timestamp = Column(DateTime(timezone=True), nullable=False)
    heart_rate = Column(Integer)
    spo2 = Column(Float)
    resp_rate = Column(Integer)
    systolic_bp = Column(Integer)
    diastolic_bp = Column(Integer)
    temperature = Column(Float)
    ews = Column(Float)
    risk_tier = Column(String)


class PatientVitals(Base):
    __tablename__ = "patient_vitals"

    id = Column(Integer, primary_key=True, autoincrement=True)
    patient_id = Column(String, ForeignKey("patients.patient_id"))
    timestamp = Column(DateTime(timezone=True), nullable=False)
    heart_rate = Column(Integer)
    spo2 = Column(Float)
    resp_rate = Column(Integer)
    systolic_bp = Column(Integer)
    diastolic_bp = Column(Integer)
    temperature = Column(Float)
    ews = Column(Float)
    risk_tier = Column(String)


class Alert(Base):
    __tablename__ = "alerts"

    alert_id = Column(UUID(as_uuid=True), primary_key=True)
    patient_id = Column(String, ForeignKey("patients.patient_id"))
    timestamp = Column(DateTime(timezone=True), nullable=False)
    ward_id = Column(String, ForeignKey("wards.ward_id"))
    bed_id = Column(String)
    ews = Column(Float)
    risk_tier = Column(String)
    alert_type = Column(String)
    message = Column(Text)
    status = Column(String)


class WardAggregate(Base):
    __tablename__ = "ward_aggregates"

    ward_id = Column(String, ForeignKey("wards.ward_id"), primary_key=True)
    snapshot_ts = Column(DateTime(timezone=True))
    occupancy = Column(Integer)
    high_risk_count = Column(Integer)
    avg_ews = Column(Float)
