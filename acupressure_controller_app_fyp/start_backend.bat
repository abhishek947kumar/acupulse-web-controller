@echo off
title AcuPulse Backend Server
cd /d "%~dp0"

echo ====================================================
echo Starting AcuPulse Backend Services (Web Edition)...
echo ====================================================

:: Check for Administrator privileges
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [Info] Requesting Administrator privileges to start PostgreSQL service...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

:: 1. Start PostgreSQL Service
echo [1/2] Ensuring PostgreSQL database service is running...
net start postgresql-x64-18
if %errorLevel% equ 0 (
    echo       PostgreSQL is running!
) else (
    echo       PostgreSQL service is already running or ready.
)

:: 2. Start FastAPI Uvicorn Server
echo.
echo [2/2] Starting FastAPI backend on http://0.0.0.0:8000 ...
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
pause
