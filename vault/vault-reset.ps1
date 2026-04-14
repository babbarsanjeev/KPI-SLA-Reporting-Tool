#Requires -Version 5.1
<#
.SYNOPSIS
    KPI-SLA Reporting Tool - Vault Reset & Credential Rotation
    Digital COE Gen AI Team - Amdocs

.DESCRIPTION
    Utility to rotate credentials in the vault.
    Options:
      - Rotate a single secret (update one password without re-entering everything)
      - Full re-initialization (same as vault-init.ps1)
      - View vault keys (names only, never values)

.PARAMETER ListKeys
    List all secret key names stored in the vault (values are NOT shown).

.PARAMETER RotateKey
    Name of a single key to update. The new value is captured securely.

.PARAMETER Reinitialize
    Fully re-initialize the vault (same as running vault-init.ps1).
#>

[CmdletBinding()]
param(
    [switch]$ListKeys,
    [string]$RotateKey,
    [switch]$Reinitialize
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Security

$VaultDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$VaultFile = Join-Path $VaultDir 'kpi-vault.dat'

function Unprotect-Vault {
    if (-not (Test-Path $VaultFile)) {
        Write-Error "Vault file not found. Run vault-init.ps1 first."
        exit 1
    }
    $encrypted = [System.IO.File]::ReadAllBytes($VaultFile)
    $decrypted = [System.Security.Cryptography.ProtectedData]::Unprotect(
        $encrypted, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    $json = [System.Text.Encoding]::UTF8.GetString($decrypted)
    [Array]::Clear($decrypted, 0, $decrypted.Length)
    return ($json | ConvertFrom-Json)
}

function Protect-Vault {
    param([psobject]$Secrets)
    $json  = $Secrets | ConvertTo-Json -Depth 3
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
    $encrypted = [System.Security.Cryptography.ProtectedData]::Protect(
        $bytes, $null, [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )
    [System.IO.File]::WriteAllBytes($VaultFile, $encrypted)
}

# -- List Keys -------------------------------------------------------------
if ($ListKeys) {
    $secrets = Unprotect-Vault
    Write-Host ''
    Write-Host '  Vault contains the following keys:' -ForegroundColor Cyan
    Write-Host '  ------------------------------------' -ForegroundColor Cyan
    foreach ($prop in $secrets.PSObject.Properties) {
        $masked = if ($prop.Name -match 'PASSWORD|SECRET|KEY|TOKEN') { '********' } else { $prop.Value }
        Write-Host "    $($prop.Name) = $masked" -ForegroundColor Gray
    }
    Write-Host ''
    exit 0
}

# -- Rotate Single Key -----------------------------------------------------
if ($RotateKey) {
    $secrets = Unprotect-Vault
    $existing = $secrets.PSObject.Properties[$RotateKey]
    if ($null -eq $existing) {
        Write-Error "Key '$RotateKey' not found in vault. Use -ListKeys to see available keys."
        exit 1
    }

    Write-Host ''
    Write-Host "  Rotating: $RotateKey" -ForegroundColor Yellow

    $secure = Read-Host "  Enter new value for $RotateKey" -AsSecureString
    $bstr   = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $newValue = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    }
    finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }

    $secrets.PSObject.Properties[$RotateKey].Value = $newValue
    Protect-Vault -Secrets $secrets

    Write-Host "  Key '$RotateKey' rotated successfully." -ForegroundColor Green
    Write-Host ''
    exit 0
}

# -- Full Re-initialization ------------------------------------------------
if ($Reinitialize) {
    Write-Host ''
    Write-Host '  Re-initializing vault (full credential capture)...' -ForegroundColor Yellow
    & (Join-Path $VaultDir 'vault-init.ps1')
    exit 0
}

# -- No parameters ---------------------------------------------------------
Write-Host @"

  KPI-SLA Vault Reset Utility
  ---------------------------

  Usage:
    .\vault-reset.ps1 -ListKeys           List all stored key names
    .\vault-reset.ps1 -RotateKey <NAME>   Rotate a single credential
    .\vault-reset.ps1 -Reinitialize       Full re-initialization

  Examples:
    .\vault-reset.ps1 -ListKeys
    .\vault-reset.ps1 -RotateKey DC_PROD_CUST_PASSWORD
    .\vault-reset.ps1 -Reinitialize

"@
