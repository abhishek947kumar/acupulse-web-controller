import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel

from app.models.therapy_session import TherapyFocus, SessionStatus


from pydantic import field_validator

class TherapySessionCreate(SQLModel):
    device_id: uuid.UUID
    focus: TherapyFocus

    @field_validator("focus", mode="before")
    @classmethod
    def normalize_focus(cls, v):
        if isinstance(v, str):
            v_lower = v.strip().lower()
            if v_lower in ("general", "sadness", "persistent_sadness"):
                return TherapyFocus.SADNESS
            elif v_lower in ("anxiety",):
                return TherapyFocus.ANXIETY
            elif v_lower in ("sleep_issues", "sleep"):
                return TherapyFocus.SLEEP_ISSUES
            elif v_lower in ("low_energy", "energy"):
                return TherapyFocus.LOW_ENERGY
        return v


class TherapySessionEnd(SQLModel):
    avg_intensity: int  # 1-10, computed/sent by frontend when session ends
    duration_minutes: int
    footstep_count: Optional[int] = 0


class TherapySessionRead(SQLModel):
    id: uuid.UUID
    user_id: uuid.UUID
    device_id: uuid.UUID
    focus: TherapyFocus
    status: SessionStatus
    avg_intensity: Optional[int]
    duration_minutes: Optional[int]
    footstep_count: Optional[int]
    started_at: datetime
    ended_at: Optional[datetime]