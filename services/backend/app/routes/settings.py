from __future__ import annotations

from fastapi import APIRouter

router = APIRouter(prefix="/api/settings", tags=["settings"])


SETTINGS = {
    "realtime_enabled": True,
    "critical_alert_sound": True,
    "theme": "light",
    "default_ward": "ALL",
    "default_time_range": "24h",
}


@router.get("")
def get_settings():
    return SETTINGS


@router.post("")
def update_settings(payload: dict):
    SETTINGS.update(payload)
    return SETTINGS
