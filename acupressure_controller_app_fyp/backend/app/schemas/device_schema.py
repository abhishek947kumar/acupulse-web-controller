import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import SQLModel

from app.models.device import DeviceStatus, SensorStatus


class DeviceCreate(SQLModel):
    model_name: str


class DeviceRead(SQLModel):
    id: uuid.UUID
    owner_id: uuid.UUID
    model_name: str
    status: DeviceStatus
    left_battery_pct: int
    right_battery_pct: int
    arch_sensor_status: SensorStatus
    heel_sensor_status: SensorStatus
    metatarsal_sensor_status: SensorStatus
    footstep_count: int
    last_calibrated_at: Optional[datetime]
    created_at: datetime


class DeviceUpdate(SQLModel):
    status: Optional[DeviceStatus] = None
    left_battery_pct: Optional[int] = None
    right_battery_pct: Optional[int] = None
    arch_sensor_status: Optional[SensorStatus] = None
    heel_sensor_status: Optional[SensorStatus] = None
    metatarsal_sensor_status: Optional[SensorStatus] = None
    footstep_count: Optional[int] = None


class DeviceCalibrate(SQLModel):
    # empty body — calibration is just a POST trigger, timestamp set server-side
    pass