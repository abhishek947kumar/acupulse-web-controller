import uuid

from sqlmodel import Session

from app.models.therapy_session import TherapySession, SessionStatus
from app.repositories.therapy_session_repo import TherapySessionRepository
from app.repositories.device_repo import DeviceRepository
from app.schemas.therapy_session_schema import TherapySessionCreate, TherapySessionEnd


class TherapyService:
    def __init__(self, db: Session):
        self.db = db
        self.session_repo = TherapySessionRepository(db)
        self.device_repo = DeviceRepository(db)

    def start_session(self, user_id: uuid.UUID, data: TherapySessionCreate) -> TherapySession:
        # Enforce one active session at a time (matches "Active Session" UI state)
        existing = self.session_repo.get_active_for_user(user_id)
        if existing:
            raise ValueError("A therapy session is already active")

        device = self.device_repo.get_by_id_and_owner(data.device_id, user_id)
        if not device:
            raise ValueError("Device not found")

        session = TherapySession(
            user_id=user_id,
            device_id=data.device_id,
            focus=data.focus,
            status=SessionStatus.ACTIVE,
        )
        return self.session_repo.create(session)

    def pause_session(self, session_id: uuid.UUID, user_id: uuid.UUID) -> TherapySession:
        session = self._get_owned_session(session_id, user_id)
        return self.session_repo.update(session, {"status": SessionStatus.PAUSED})

    def resume_session(self, session_id: uuid.UUID, user_id: uuid.UUID) -> TherapySession:
        session = self._get_owned_session(session_id, user_id)
        return self.session_repo.update(session, {"status": SessionStatus.ACTIVE})

    def end_session(
        self, session_id: uuid.UUID, user_id: uuid.UUID, data: TherapySessionEnd
    ) -> TherapySession:
        # Save-only-on-end: avg_intensity + duration written here, matches
        # frontend which keeps live slider changes in local state only.
        from datetime import datetime, timezone

        session = self._get_owned_session(session_id, user_id)
        update_data = {
            "status": SessionStatus.ENDED,
            "avg_intensity": data.avg_intensity,
            "duration_minutes": data.duration_minutes,
            "footstep_count": data.footstep_count or 0,
            "ended_at": datetime.now(timezone.utc),
        }
        return self.session_repo.update(session, update_data)

    def get_history(self, user_id: uuid.UUID, skip: int = 0, limit: int = 20):
        return self.session_repo.get_by_user(user_id, skip, limit)

    def _get_owned_session(self, session_id: uuid.UUID, user_id: uuid.UUID) -> TherapySession:
        session = self.session_repo.get_by_id_and_user(session_id, user_id)
        if not session:
            raise ValueError("Session not found")
        return session