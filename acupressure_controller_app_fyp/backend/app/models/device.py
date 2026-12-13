import uuid
import enum
from datetime import datetime, timezone
from typing import Optional, List, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.therapy_session import TherapySession


class DeviceStatus(str, enum.Enum):
    CONNECTED = "connected"
    DISCONNECTED = "disconnected"
    PAIRING = "pairing"


class SensorStatus(str, enum.Enum):
    OPTIMAL = "optimal"
    DEGRADED = "degraded"
    OFFLINE = "offline"


class Device(SQLModel, table=True):
    __tablename__ = "devices"

    id: Optional[uuid.UUID] = Field(default_factory=uuid.uuid4, primary_key=True)
    owner_id: uuid.UUID = Field(foreign_key="users.id")

    model_name: str
    status: DeviceStatus = Field(default=DeviceStatus.DISCONNECTED)

    left_battery_pct: int = 0
    right_battery_pct: int = 0

    arch_sensor_status: SensorStatus = Field(default=SensorStatus.OPTIMAL)
    heel_sensor_status: SensorStatus = Field(default=SensorStatus.OPTIMAL)
    metatarsal_sensor_status: SensorStatus = Field(default=SensorStatus.OPTIMAL)

    footstep_count: int = Field(default=0)

    last_calibrated_at: Optional[datetime] = None

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    owner: Optional["User"] = Relationship(back_populates="devices")
    therapy_sessions: List["TherapySession"] = Relationship(back_populates="device")