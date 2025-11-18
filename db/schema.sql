CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS wards (
    ward_id        TEXT PRIMARY KEY,
    name           TEXT NOT NULL,
    capacity       INTEGER NOT NULL,
    location       TEXT
);

CREATE TABLE IF NOT EXISTS patients (
    patient_id          TEXT PRIMARY KEY,
    full_name           TEXT NOT NULL,
    age                 INTEGER NOT NULL,
    sex                 TEXT NOT NULL,
    primary_diagnosis   TEXT,
    risk_group          TEXT,
    ward_id             TEXT REFERENCES wards (ward_id),
    bed_id              TEXT,
    admission_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vitals_latest (
    patient_id   TEXT PRIMARY KEY REFERENCES patients (patient_id) ON DELETE CASCADE,
    timestamp    TIMESTAMPTZ NOT NULL,
    heart_rate   INTEGER,
    spo2         REAL,
    resp_rate    INTEGER,
    systolic_bp  INTEGER,
    diastolic_bp INTEGER,
    temperature  REAL,
    ews          REAL,
    risk_tier    TEXT
);

CREATE TABLE IF NOT EXISTS patient_vitals (
    id           BIGSERIAL PRIMARY KEY,
    patient_id   TEXT REFERENCES patients (patient_id) ON DELETE CASCADE,
    timestamp    TIMESTAMPTZ NOT NULL,
    heart_rate   INTEGER,
    spo2         REAL,
    resp_rate    INTEGER,
    systolic_bp  INTEGER,
    diastolic_bp INTEGER,
    temperature  REAL,
    ews          REAL,
    risk_tier    TEXT
);

CREATE INDEX IF NOT EXISTS idx_patient_vitals_patient_ts
    ON patient_vitals (patient_id, timestamp DESC);

CREATE TABLE IF NOT EXISTS alerts (
    alert_id     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id   TEXT REFERENCES patients (patient_id) ON DELETE CASCADE,
    timestamp    TIMESTAMPTZ NOT NULL,
    ward_id      TEXT REFERENCES wards (ward_id),
    bed_id       TEXT,
    ews          REAL,
    risk_tier    TEXT,
    alert_type   TEXT,
    message      TEXT,
    status       TEXT DEFAULT 'OPEN'
);

CREATE TABLE IF NOT EXISTS ward_aggregates (
    ward_id          TEXT PRIMARY KEY REFERENCES wards (ward_id) ON DELETE CASCADE,
    snapshot_ts      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    occupancy        INTEGER,
    high_risk_count  INTEGER,
    avg_ews          REAL
);
