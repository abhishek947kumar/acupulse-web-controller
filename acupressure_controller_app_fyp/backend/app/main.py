from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.endpoints.router import api_router
from app.core.config import settings

app = FastAPI(title="AcuPulse API", version="1.0.0")

cors_origins = settings.get_cors_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=(cors_origins != ["*"]),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "service": "AcuPulse API"}


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "healthy"}


app.include_router(api_router, prefix="/api/v1")
