@echo off
REM ══════════════════════════════════════════════════════════════
REM  KPI-SLA Reporting Tool — Secure Full-Stack Launcher
REM  Digital COE Gen AI Team — Amdocs
REM
REM  Decrypts vault once, then launches both frontend and backend
REM  in separate windows with secrets injected.
REM ══════════════════════════════════════════════════════════════

title KPI-SLA Full Stack (Secure)

echo.
echo   KPI-SLA Reporting Tool — Full Stack Secure Launch
echo   Digital COE Gen AI Team — Amdocs
echo   ──────────────────────────────────────────────────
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

echo   Vault secrets loaded.
echo.

REM Launch backend in a new window (inherits current env)
echo   Launching FastAPI backend...
start "KPI-SLA Backend" cmd /k "cd /d %~dp0backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

REM Small delay to let backend start
timeout /t 3 /nobreak >nul

REM Launch frontend in a new window (inherits current env)
echo   Launching Next.js frontend...
start "KPI-SLA Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo   Both services starting:
echo     Frontend: http://localhost:3000
echo     Backend:  http://localhost:8000
echo.
echo   Close this window or press any key to exit.
echo   (Frontend and backend will keep running in their own windows)
echo.
pause
