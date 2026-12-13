import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from typing import List

from app.core.database import get_db
from app.api.v1.dependencies import get_current_active_user
from app.models.user import User
from app.schemas.therapy_session_schema import (
    TherapySessionCreate,
    TherapySessionEnd,
    TherapySessionRead,
)
from app.services.therapy_service import TherapyService

router = APIRouter(prefix="/therapy", tags=["therapy"])


@router.post("/sessions", response_model=TherapySessionRead, status_code=status.HTTP_201_CREATED)
def start_session(
    data: TherapySessionCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = TherapyService(db)
    try:
        return service.start_session(current_user.id, data)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/sessions/{session_id}/pause", response_model=TherapySessionRead)
def pause_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = TherapyService(db)
    try:
        return service.pause_session(session_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/sessions/{session_id}/resume", response_model=TherapySessionRead)
def resume_session(
    session_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = TherapyService(db)
    try:
        return service.resume_session(session_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/sessions/{session_id}/end", response_model=TherapySessionRead)
def end_session(
    session_id: uuid.UUID,
    data: TherapySessionEnd,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = TherapyService(db)
    try:
        return service.end_session(session_id, current_user.id, data)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.get("/sessions", response_model=List[TherapySessionRead])
def get_history(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = TherapyService(db)
    return service.get_history(current_user.id, skip, limit)