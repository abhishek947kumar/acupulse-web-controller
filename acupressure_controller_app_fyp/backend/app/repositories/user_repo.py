from typing import Optional

from sqlmodel import Session, select

from app.models.user import User
from app.repositories.base_repository import BaseRepository


class UserRepository(BaseRepository[User]):
    def __init__(self, db: Session):
        super().__init__(User, db)

    def get_by_email(self, email: str) -> Optional[User]:
        statement = select(User).where(User.email == email)
        return self.db.exec(statement).first()

    def get_by_patient_code(self, patient_code: str) -> Optional[User]:
        statement = select(User).where(User.patient_code == patient_code)
        return self.db.exec(statement).first()