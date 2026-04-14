#Requires -Version 5.1
<#
.SYNOPSIS
    KPI-SLA Reporting Tool - Vault Secret Retrieval (Windows DPAPI)
    Digital COE Gen AI Team - Amdocs

.DESCRIPTION
    Reads kpi-vault.dat, decrypts it using Windows DPAPI, and either:
      - Returns ALL secrets as a hashtable (no parameters)
      - Returns a SINGLE secret value (-Key parameter)
      - Exports ALL secrets as environment variables (-Export switch)

    Called by start-kpi.cmd / start-backend.cmd to inject credentials
    into process environment variables before launching the application.

.PARAMETER Key
    Optional. Return only the value for this specific key.

.PARAMETER Export
    Optional. Export all secrets as environment variables in the current process.

.EXAMPLE
    # Get all secrets as hashtable
    $secrets = & .\get-secret.ps1

.EXAMPLE
    # Get a single secret
    $password = & .\get-secret.ps1 -Key 'DC_PROD_CUST_PASSWORD'

.EXAMPLE
    # Export all secrets as env vars in current process
    & .\get-secret.ps1 -Export
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $false)]
    [string]$Key,

    [Parameter(Mandatory = $false)]
    [switch]$Export
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Security

$VaultDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$VaultFile = Join-Path $VaultDir 'kpi-vault.dat'

if (-not (Test-Path $VaultFile)) {
    Write-Error @"
Vault file not found: $VaultFile

Run vault-init.ps1 first to initialize the vault:
  powershell -ExecutionPolicy Bypass -File vault\vault-init.ps1
"@
    exit 1
}

try {
    $encrypted = [System.IO.File]::ReadAllBytes($VaultFile)

    $decrypted = [System.Security.Cryptography.ProtectedData]::Unprotect(
        $encrypted,
        $null,
        [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )

    $json    = [System.Text.Encoding]::UTF8.GetString($decrypted)
    $secrets = $json | ConvertFrom-Json

    # Clear sensitive byte arrays from memory
    [Array]::Clear($decrypted, 0, $decrypted.Length)
}
catch [System.Security.Cryptography.CryptographicException] {
    Write-Error @"
Failed to decrypt vault. This can happen if:
  - The vault was created by a different Windows user
  - The vault was created on a different machine
  - The vault file is corrupted

Re-run vault-init.ps1 to create a new vault for this user/machine.
"@
    exit 1
}

if ($Key) {
    $value = $secrets.PSObject.Properties[$Key]
    if ($null -eq $value) {
        Write-Error "Key '$Key' not found in vault. Available keys: $($secrets.PSObject.Properties.Name -join ', ')"
        exit 1
    }
    return $value.Value
}

if ($Export) {
    foreach ($prop in $secrets.PSObject.Properties) {
        [System.Environment]::SetEnvironmentVariable($prop.Name, $prop.Value, 'Process')
    }
    Write-Host "  Vault: $($secrets.PSObject.Properties.Name.Count) secrets loaded into process environment" -ForegroundColor DarkGray
    return
}

return $secrets
