import uuid
from datetime import datetime, timezone

from sqlmodel import Session

from app.models.device import Device, DeviceStatus
from app.repositories.device_repo import DeviceRepository
from app.schemas.device_schema import DeviceCreate, DeviceUpdate


class DeviceService:
    def __init__(self, db: Session):
        self.db = db
        self.device_repo = DeviceRepository(db)

    def list_devices(self, owner_id: uuid.UUID):
        return self.device_repo.get_by_owner(owner_id)

    def get_device(self, device_id: uuid.UUID, owner_id: uuid.UUID) -> Device:
        device = self.device_repo.get_by_id_and_owner(device_id, owner_id)
        if not device:
            raise ValueError("Device not found")
        return device

    def pair_device(self, owner_id: uuid.UUID, data: DeviceCreate) -> Device:
        # Check if device with same model_name is already paired for this user
        existing_devices = self.device_repo.get_by_owner(owner_id)
        for existing in existing_devices:
            if existing.model_name.strip().lower() == data.model_name.strip().lower():
                # Re-connect existing device instead of creating a duplicate
                return self.device_repo.update(existing, {
                    "status": DeviceStatus.CONNECTED,
                    "updated_at": datetime.now(timezone.utc)
                })

        device = Device(
            owner_id=owner_id,
            model_name=data.model_name,
            status=DeviceStatus.CONNECTED,
            left_battery_pct=85,
            right_battery_pct=85,
        )
        return self.device_repo.create(device)

    def update_device(self, device_id: uuid.UUID, owner_id: uuid.UUID, data: DeviceUpdate) -> Device:
        device = self.get_device(device_id, owner_id)
        update_data = data.dict(exclude_unset=True)
        return self.device_repo.update(device, update_data)

    def calibrate_device(self, device_id: uuid.UUID, owner_id: uuid.UUID) -> Device:
        device = self.get_device(device_id, owner_id)
        return self.device_repo.update(device, {"last_calibrated_at": datetime.now(timezone.utc)})

    def disconnect_device(self, device_id: uuid.UUID, owner_id: uuid.UUID) -> Device:
        device = self.get_device(device_id, owner_id)
        return self.device_repo.update(device, {"status": DeviceStatus.DISCONNECTED})

    def record_steps(self, device_id: uuid.UUID, owner_id: uuid.UUID, increment: int = 1) -> Device:
        device = self.get_device(device_id, owner_id)
        new_count = (device.footstep_count or 0) + increment
        return self.device_repo.update(device, {"footstep_count": new_count, "updated_at": datetime.now(timezone.utc)})

    def delete_device(self, device_id: uuid.UUID, owner_id: uuid.UUID) -> None:
        device = self.get_device(device_id, owner_id)
        self.device_repo.delete(device)