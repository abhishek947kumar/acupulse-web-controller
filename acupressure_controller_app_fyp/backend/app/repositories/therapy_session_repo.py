import uuid
from typing import List

from sqlmodel import Session, select

from app.models.therapy_session import TherapySession, SessionStatus
from app.repositories.base_repository import BaseRepository


class TherapySessionRepository(BaseRepository[TherapySession]):
    def __init__(self, db: Session):
        super().__init__(TherapySession, db)

    def get_by_user(self, user_id: uuid.UUID, skip: int = 0, limit: int = 20) -> List[TherapySession]:
        statement = (
            select(TherapySession)
            .where(TherapySession.user_id == user_id)
            .order_by(TherapySession.started_at.desc())
            .offset(skip)
            .limit(limit)
        )
        return self.db.exec(statement).all()

    def get_active_for_user(self, user_id: uuid.UUID) -> TherapySession | None:
        statement = select(TherapySession).where(
            TherapySession.user_id == user_id,
            TherapySession.status == SessionStatus.ACTIVE,
        )
        return self.db.exec(statement).first()

    def get_by_id_and_user(self, session_id: uuid.UUID, user_id: uuid.UUID) -> TherapySession | None:
        statement = select(TherapySession).where(
            TherapySession.id == session_id, TherapySession.user_id == user_id
        )
        return self.db.exec(statement).first()