import uuid
from typing import List

from sqlmodel import Session, select

from app.models.device import Device
from app.repositories.base_repository import BaseRepository


class DeviceRepository(BaseRepository[Device]):
    def __init__(self, db: Session):
        super().__init__(Device, db)

    def get_by_owner(self, owner_id: uuid.UUID) -> List[Device]:
        statement = select(Device).where(Device.owner_id == owner_id)
        return self.db.exec(statement).all()

    def get_by_id_and_owner(self, device_id: uuid.UUID, owner_id: uuid.UUID) -> Device | None:
        statement = select(Device).where(
            Device.id == device_id, Device.owner_id == owner_id
        )
        return self.db.exec(statement).first()