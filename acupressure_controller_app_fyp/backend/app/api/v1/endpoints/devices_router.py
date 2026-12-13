import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session
from typing import List

from app.core.database import get_db
from app.api.v1.dependencies import get_current_active_user
from app.models.user import User
from app.schemas.device_schema import DeviceCreate, DeviceRead, DeviceUpdate
from app.services.device_service import DeviceService

router = APIRouter(prefix="/devices", tags=["devices"])


@router.get("/", response_model=List[DeviceRead])
def list_devices(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    return service.list_devices(current_user.id)


@router.post("/", response_model=DeviceRead, status_code=status.HTTP_201_CREATED)
def pair_device(
    data: DeviceCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    return service.pair_device(current_user.id, data)


@router.get("/{device_id}", response_model=DeviceRead)
def get_device(
    device_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        return service.get_device(device_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.patch("/{device_id}", response_model=DeviceRead)
def update_device(
    device_id: uuid.UUID,
    data: DeviceUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        return service.update_device(device_id, current_user.id, data)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{device_id}/calibrate", response_model=DeviceRead)
def calibrate_device(
    device_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        return service.calibrate_device(device_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{device_id}/disconnect", response_model=DeviceRead)
def disconnect_device(
    device_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        return service.disconnect_device(device_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.post("/{device_id}/steps", response_model=DeviceRead)
def record_steps(
    device_id: uuid.UUID,
    increment: int = 1,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        return service.record_steps(device_id, current_user.id, increment)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))


@router.delete("/{device_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_device(
    device_id: uuid.UUID,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    service = DeviceService(db)
    try:
        service.delete_device(device_id, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))