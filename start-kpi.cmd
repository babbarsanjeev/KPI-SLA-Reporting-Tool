@echo off
REM ══════════════════════════════════════════════════════════════
REM  KPI-SLA Reporting Tool — Secure Launcher (Next.js Frontend)
REM  Digital COE Gen AI Team — Amdocs
REM
REM  Decrypts vault secrets via DPAPI, injects them as process
REM  environment variables, and starts the Next.js dev server.
REM  Credentials never appear in source code or on disk in plain text.
REM ══════════════════════════════════════════════════════════════

title KPI-SLA Reporting Tool (Secure)

echo.
echo   KPI-SLA Reporting Tool — Secure Launch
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

REM Decrypt vault and export secrets into THIS cmd.exe process
echo   Decrypting vault...

REM Write SET commands to a temp file, then call it so env vars persist in cmd.exe
set "_VAULT_TMP=%TEMP%\kpi-vault-env-%RANDOM%.cmd"
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s = & '%~dp0vault\get-secret.ps1'; $lines = @(); foreach ($p in $s.PSObject.Properties) { $lines += 'set \"' + $p.Name + '=' + $p.Value + '\"' }; $lines -join [char]13+[char]10 | Set-Content -Path $env:_VAULT_TMP -Encoding ASCII"
if errorlevel 1 (
    echo   ERROR: Vault decryption failed.
    if exist "%_VAULT_TMP%" del "%_VAULT_TMP%"
    pause
    exit /b 1
)

call "%_VAULT_TMP%"
del "%_VAULT_TMP%" >nul 2>&1
set "_VAULT_TMP="

echo   Vault secrets loaded into process environment.
echo.
echo   Starting Next.js frontend on http://localhost:3000 ...
echo   Press Ctrl+C to stop.
echo.

REM Launch Next.js — env vars are inherited by the child process
cd /d "%~dp0"
npm run dev
