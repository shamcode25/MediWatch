# MediWatch – Real-Time Patient Vitals Analytics Platform

MediWatch is an end-to-end, streaming-first healthcare monitoring stack that ingests synthetic vitals, computes Early Warning Scores (EWS) with Spark Structured Streaming, persists curated views in Postgres, and serves them to a React + MUI command center with real-time alerting.

> ✅ **Fully operational** – Complete pipeline: Generator → Kafka → Spark → Postgres → FastAPI → React/WebSocket. All data flows through the real streaming pipeline, no mock data.

## Repository Layout

```
.
├── docs/                # Architecture & data model references
├── db/                  # Postgres schema & migrations
├── infra/               # Docker compose & infra scripts
└── services/
    ├── backend/         # FastAPI application (to be refactored for Postgres)
    ├── frontend/        # React dashboard (to be rewired to real API)
    ├── generator/       # Synthetic vitals producer (Kafka writer)
    └── streaming/       # Spark Structured Streaming jobs
```

## Target Architecture

1. **Synthetic Generator** – seeds patients into Postgres and continuously publishes vitals to Kafka topics (`vitals_raw`, optional metadata topics).
2. **Kafka** – durable transport for vitals and generated alerts.
3. **Spark Structured Streaming** – consumes Kafka, computes EWS / risk tiers, detects anomalies, and writes:
   - `vitals_latest` (upserts)
   - `patient_vitals` (history)
   - `alerts` (append & optional Kafka publish)
4. **Postgres** – serving layer for FastAPI, holding patient metadata, vitals, alerts, and ward aggregates.
5. **FastAPI** – REST + WebSocket API backed by Postgres.
6. **React + MUI** – hospital dashboard subscribing to API/WebSocket for real-time awareness.

See `docs/ARCHITECTURE.md` for a detailed component view and `docs/DATA_MODEL.md` for schemas.

## Getting Started

### Prerequisites

- Docker Desktop (or Docker Engine + Docker Compose)
- Git

### Quick Start

1. **Clone and navigate**:
   ```bash
   git clone <your-repo-url>
   cd MediWatch
   ```

2. **Start all services**:
   ```bash
   cd infra
   docker compose up -d
   ```

   This starts:
   - Zookeeper & Kafka (message broker)
   - Postgres (serving database)
   - Synthetic Vitals Generator (publishes to Kafka)
   - Spark Structured Streaming (processes Kafka → Postgres)
   - FastAPI Backend (REST API + WebSocket)
   - React Frontend (UI dashboard)

3. **Wait for data to populate** (~30 seconds):
   ```bash
   docker logs mediwatch-generator  # Should show publishing messages
   docker logs mediwatch-spark      # Should show processing batches
   ```

4. **Access the application**:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000/api
   - API Health: http://localhost:8000/health

### Verify Data Flow

```bash
# Check vitals are being generated and processed
docker exec mediwatch-postgres psql -U mediwatch -d mediwatch -c "SELECT COUNT(*) FROM vitals_latest;"

# Check alerts are being created
docker exec mediwatch-postgres psql -U mediwatch -d mediwatch -c "SELECT COUNT(*) FROM alerts;"
```

### Stopping Services

```bash
cd infra
docker compose down
```

To completely reset (clears database and Kafka data):
```bash
docker compose down -v
docker volume rm infra_spark_checkpoints  # If it exists
```

## Architecture

See `docs/ARCHITECTURE.md` for a detailed component view and `docs/DATA_MODEL.md` for schemas.

## Contributing

PRs and design discussions welcome! See `docs/ARCHITECTURE.md` for implementation details.