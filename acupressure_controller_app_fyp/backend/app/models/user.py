import uuid
from datetime import datetime, timezone
from typing import Optional, List, TYPE_CHECKING

from sqlmodel import SQLModel, Field, Relationship

if TYPE_CHECKING:
    from app.models.device import Device
    from app.models.therapy_session import TherapySession


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[uuid.UUID] = Field(default_factory=uuid.uuid4, primary_key=True)

    email: str = Field(unique=True, index=True, nullable=False)
    hashed_password: str

    full_name: str
    age: Optional[int] = None
    patient_code: str = Field(unique=True, index=True)

    is_active: bool = True

    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    devices: List["Device"] = Relationship(back_populates="owner")
    therapy_sessions: List["TherapySession"] = Relationship(back_populates="user")