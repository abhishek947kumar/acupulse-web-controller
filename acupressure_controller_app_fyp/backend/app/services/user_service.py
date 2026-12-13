import uuid

from sqlmodel import Session

from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.user_schema import UserUpdate


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

    def get_profile(self, user_id: uuid.UUID) -> User:
        user = self.user_repo.get(user_id)
        if not user:
            raise ValueError("User not found")
        return user

    def update_profile(self, user_id: uuid.UUID, data: UserUpdate) -> User:
        user = self.get_profile(user_id)
        update_data = data.dict(exclude_unset=True)
        return self.user_repo.update(user, update_data)