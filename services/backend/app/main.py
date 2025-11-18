from __future__ import annotations

import asyncio
from datetime import datetime, timezone

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from .database import SessionLocal
from .models import Alert
from .routes import alerts, analytics, dashboard, monitor, patients, settings, wards

app = FastAPI(title="MediWatch API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router)
app.include_router(monitor.router)
app.include_router(patients.router)
app.include_router(alerts.router)
app.include_router(wards.router)
app.include_router(analytics.router)
app.include_router(settings.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "timestamp": datetime.now(timezone.utc)}


class AlertStreamer:
    def __init__(self) -> None:
        self.last_seen: datetime | None = None

    async def stream(self, websocket: WebSocket):
        await websocket.accept()
        try:
            while True:
                await asyncio.sleep(2)
                alerts_payload = self.fetch_new_alerts()
                if alerts_payload:
                    await websocket.send_json({"event": "alert.batch", "alerts": alerts_payload})
        except WebSocketDisconnect:
            return

    def fetch_new_alerts(self):
        with SessionLocal() as session:
            query = select(Alert).order_by(Alert.timestamp.desc()).limit(20)
            rows = session.execute(query).scalars().all()
            payload = []
            for alert in rows:
                payload.append(
                    {
                        "alert_id": str(alert.alert_id),
                        "patient_id": alert.patient_id,
                        "timestamp": alert.timestamp.isoformat(),
                        "ward_id": alert.ward_id,
                        "bed_id": alert.bed_id,
                        "ews": alert.ews,
                        "risk_tier": alert.risk_tier,
                        "alert_type": alert.alert_type,
                        "message": alert.message,
                        "status": alert.status,
                    }
                )
            return payload


streamer = AlertStreamer()


@app.websocket("/ws/alerts")
async def ws_alerts(websocket: WebSocket):
    await streamer.stream(websocket)
