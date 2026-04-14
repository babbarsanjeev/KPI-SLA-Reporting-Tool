@echo off
REM ══════════════════════════════════════════════════════════════
REM  KPI-SLA Reporting Tool — Secure Launcher (FastAPI Backend)
REM  Digital COE Gen AI Team — Amdocs
REM
REM  Decrypts vault secrets via DPAPI, injects them as process
REM  environment variables, and starts the FastAPI backend server.
REM ══════════════════════════════════════════════════════════════

title KPI-SLA Backend (Secure)

echo.
echo   KPI-SLA Backend — Secure Launch
echo   Digital COE Gen AI Team — Amdocs
echo   ──────────────────────────────────────
echo.

REM Check vault file exists
if not exist "%~dp0vault\kpi-vault.dat" (
    echo   ERROR: Vault not initialized.
    echo   Run:  powershell -ExecutionPolicy Bypass -File vault\vault-init.ps1
    echo.
    pause
    exit /b 1
)

REM Decrypt vault and export secrets into this process's environment
echo   Decrypting vault...
powershell -NoProfile -ExecutionPolicy Bypass -Command "& '%~dp0vault\get-secret.ps1' -Export"
if errorlevel 1 (
    echo   ERROR: Vault decryption failed.
    pause
    exit /b 1
)

echo   Vault secrets loaded into process environment.
echo.
echo   Starting FastAPI backend on http://localhost:8000 ...
echo   Press Ctrl+C to stop.
echo.

REM Launch FastAPI — env vars are inherited by the child process
cd /d "%~dp0backend"
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
