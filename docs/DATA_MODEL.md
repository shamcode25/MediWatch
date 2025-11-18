# MediWatch Data Model

All analytic surfaces come from tables populated by Spark Structured Streaming.

## Core Tables

### `wards`
| Column          | Type        | Notes                       |
|-----------------|-------------|-----------------------------|
| ward_id (PK)    | text        | ICU / ER / Ward-A, etc.     |
| name            | text        | Display label               |
| capacity        | int         | Nominal bed count           |
| location        | text        | Optional metadata           |

### `patients`
| Column               | Type      | Notes                                   |
|----------------------|-----------|-----------------------------------------|
| patient_id (PK)      | text      | Stable synthetic identifier             |
| full_name            | text      | Generated name                          |
| age                  | int       |                                         |
| sex                  | text      | 'M'/'F'/'X'                            |
| primary_diagnosis    | text      | e.g., "Sepsis"                         |
| risk_group           | text      | Baseline risk (LOW/MED/HIGH)           |
| ward_id (FK)         | text      | Current ward                           |
| bed_id               | text      | Bed/unit identifier                    |
| admission_timestamp  | timestamptz | When the stay began                  |

### `vitals_latest`
| Column       | Type        | Notes                                  |
|--------------|-------------|----------------------------------------|
| patient_id   | text (PK)   | FK to `patients`                       |
| timestamp    | timestamptz | Time of latest reading                  |
| heart_rate   | int         |                                        |
| spo2         | float       |                                        |
| resp_rate    | int         |                                        |
| systolic_bp  | int         |                                        |
| diastolic_bp | int         |                                        |
| temperature  | float       |                                        |
| ews          | float       | Early Warning Score                    |
| risk_tier    | text        | LOW / MEDIUM / HIGH / CRITICAL         |

### `patient_vitals`
Append-only history written by Spark.

| Column       | Type        |
|--------------|-------------|
| id (PK)      | bigserial   |
| patient_id   | text        |
| timestamp    | timestamptz |
| heart_rate   | int         |
| spo2         | float       |
| resp_rate    | int         |
| systolic_bp  | int         |
| diastolic_bp | int         |
| temperature  | float       |
| ews          | float       |
| risk_tier    | text        |

### `alerts`
| Column       | Type        | Notes                                               |
|--------------|-------------|-----------------------------------------------------|
| alert_id (PK)| uuid        | Generated per alert                                 |
| patient_id   | text        | FK to `patients`                                    |
| timestamp    | timestamptz | When alert triggered                                |
| ward_id      | text        | Ward context                                        |
| bed_id       | text        |                                                     |
| ews          | float       | Score when alert fired                              |
| risk_tier    | text        | Tier at trigger                                     |
| alert_type   | text        | e.g., RESPIRATORY_DISTRESS                          |
| message      | text        | Human readable reason                               |
| status       | text        | OPEN / ACK / CLOSED                                 |

### `ward_aggregates`
Spark or periodic jobs can populate ward KPIs (occupancy, avg EWS, high-risk counts) to speed up dashboard queries.

## Kafka Schemas

### `vitals_raw`
```json
{
  "reading_id": "UUID",
  "patient_id": "P-1001",
  "timestamp": "2025-11-17T10:05:00.123Z",
  "heart_rate": 88,
  "spo2": 96.3,
  "resp_rate": 18,
  "systolic_bp": 118,
  "diastolic_bp": 74,
  "temperature": 37.1,
  "ward_id": "ICU",
  "bed_id": "ICU-5"
}
```

### `alerts`
Optional Kafka fan-out for downstream processors:
```json
{
  "alert_id": "uuid",
  "patient_id": "P-1001",
  "timestamp": "2025-11-17T10:05:00.123Z",
  "ews": 7.5,
  "risk_tier": "CRITICAL",
  "alert_type": "RESPIRATORY_DISTRESS",
  "message": "SpO2 < 85% and RR > 30",
  "ward_id": "ICU",
  "bed_id": "ICU-5"
}
```

## Relationships
- `patients.ward_id` → `wards.ward_id`
- `vitals_latest.patient_id`, `patient_vitals.patient_id`, `alerts.patient_id` → `patients.patient_id`
- `alerts.ward_id` → `wards.ward_id`

These constraints ensure FastAPI can join data efficiently for dashboards and monitors.
