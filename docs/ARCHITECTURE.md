# MediWatch Architecture

MediWatch is intentionally structured as a streaming-first platform. Synthetic vitals traverse a real pipeline so the UI always reflects data that lived in Kafka and Postgres, never in mock JSON files.

```
┌──────────────┐     ┌────────┐     ┌──────────────┐     ┌─────────────┐     ┌─────────────┐
│ Generator    │ --> │ Kafka  │ --> │ Spark Stream │ --> │ Postgres     │ --> │ FastAPI API │
│ (Python)     │     │ topics │     │ (EWS + risk) │     │ serving DB   │     │ + WebSocket │
└──────────────┘     └────────┘     └──────────────┘     └─────────────┘     └─────────────┘
                                                                               │
                                                                               ▼
                                                                           React + MUI
```

## Components

### 1. Synthetic Generator (`services/generator`)
- Seeds `patients` and `wards` tables once (idempotent).
- Emits vitals to Kafka topic `vitals_raw` at configurable cadence.
- Simulates realistic deterioration patterns to trigger alerts.

### 2. Kafka (`infra/docker-compose.yml`)
- Topics:
  - `vitals_raw`: high-frequency vitals stream.
  - `alerts`: optional downstream alert fan-out.
- Retention tuned so Spark can replay recent history if needed.

### 3. Spark Structured Streaming (`services/streaming`)
- Reads `vitals_raw` with watermarking + checkpointing.
- Computes Early Warning Score using NEWS2-like rules.
- Detects anomalies (EWS threshold, sudden deltas) and writes alerts.
- JDBC sinks:
  - `vitals_latest` (upsert/merge by `patient_id`).
  - `patient_vitals` (append-only history).
  - `alerts` (append, plus optional Kafka publish).

### 4. Postgres (`db/schema.sql`)
- Authoritative source for patients, wards, and Spark outputs.
- Backed by migrations for reproducible setup.

### 5. FastAPI Backend (`services/backend`)
- SQLAlchemy models map to DB tables.
- REST endpoints for dashboards, monitor, alerts, patients, wards.
- WebSocket `/ws/alerts` polls or LISTEN/NOTIFYs for new alerts.
- Packaged with Dockerfile so Compose can run it behind Uvicorn.

### 6. React Frontend (`services/frontend`)
- Uses Vite + TypeScript + MUI.
- Consumes REST APIs and websockets only; no mock data.
- Views: Dashboard, Monitor, Alerts, Alert Detail, Patient Detail, Wards, Settings.

### 7. Infra / Dev Experience (`infra/`)
- Single `docker compose` that brings up Kafka, Zookeeper (or KRaft), Postgres, backend, frontend, generator.
- Spark jobs can run as a service or submitted externally (document both options).

## Data Flow Sequence

1. **Seed** – Run DB migrations, insert synthetic patients/wards.
2. **Stream** – Generator pushes vitals into Kafka.
3. **Process** – Spark job consumes Kafka, writes Postgres tables, emits alerts.
4. **Serve** – FastAPI reads Postgres (and websockets watch for new alerts).
5. **Visualize** – React UI fetches KPIs/tables and receives live alerts.

Each hop is observable (logs/metrics) so we can verify there are no mock shortcuts.
