import uuid
import enum
from datetime import datetime, timezone
from typing import Optional, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.device import Device


class TherapyFocus(str, enum.Enum):
    SADNESS = "persistent_sadness"
    ANXIETY = "anxiety"
    SLEEP_ISSUES = "sleep_issues"
    LOW_ENERGY = "low_energy"


class SessionStatus(str, enum.Enum):
    ACTIVE = "active"
    PAUSED = "paused"
    ENDED = "ended"


class TherapySession(SQLModel, table=True):
    __tablename__ = "therapy_sessions"

    id: Optional[uuid.UUID] = Field(default_factory=uuid.uuid4, primary_key=True)
    user_id: uuid.UUID = Field(foreign_key="users.id")
    device_id: uuid.UUID = Field(foreign_key="devices.id")

    focus: TherapyFocus
    status: SessionStatus = Field(default=SessionStatus.ACTIVE)

    avg_intensity: Optional[int] = None
    duration_minutes: Optional[int] = None
    footstep_count: Optional[int] = Field(default=0)

    started_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    ended_at: Optional[datetime] = None

    user: Optional["User"] = Relationship(back_populates="therapy_sessions")
    device: Optional["Device"] = Relationship(back_populates="therapy_sessions")