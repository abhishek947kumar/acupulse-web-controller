import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel


class UserCreate(SQLModel):
    email: str
    password: str
    full_name: str
    age: Optional[int] = None


class UserLogin(SQLModel):
    email: str
    password: str


class UserRead(SQLModel):
    id: uuid.UUID
    email: str
    full_name: str
    age: Optional[int]
    patient_code: str
    is_active: bool
    created_at: datetime


class UserUpdate(SQLModel):
    full_name: Optional[str] = None
    age: Optional[int] = None


class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


class PasswordChange(SQLModel):
    current_password: str
    new_password: str


class PasswordReset(SQLModel):
    email: str
    new_password: str