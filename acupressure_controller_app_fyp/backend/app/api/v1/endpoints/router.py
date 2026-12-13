from fastapi import APIRouter

from app.api.v1.endpoints import auth_router, users_router, devices_router, therapy_router

api_router = APIRouter()

api_router.include_router(auth_router.router)
api_router.include_router(users_router.router)
api_router.include_router(devices_router.router)
api_router.include_router(therapy_router.router)