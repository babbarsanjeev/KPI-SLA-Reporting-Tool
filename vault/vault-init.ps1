#Requires -Version 5.1
<#
.SYNOPSIS
    KPI-SLA Reporting Tool - Vault Initialization (Windows DPAPI)
    Digital COE Gen AI Team - Amdocs

.DESCRIPTION
    Captures database credentials interactively, encrypts them using
    Windows DPAPI, and stores them in kpi-vault.dat.

    DPAPI binds encryption to the current Windows user account and machine.
    Only the same user on the same machine can decrypt the vault file.

.NOTES
    Run once per machine/user. Re-run to rotate credentials.
    The vault file (kpi-vault.dat) must NEVER be committed to source control.
#>

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Security

$VaultDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$VaultFile = Join-Path $VaultDir 'kpi-vault.dat'

function Write-Banner {
    Write-Host ''
    Write-Host '    ==========================================================' -ForegroundColor Cyan
    Write-Host '    KPI-SLA Reporting Tool - Secure Vault Initialization' -ForegroundColor Cyan
    Write-Host '    Digital COE Gen AI Team - Amdocs' -ForegroundColor Cyan
    Write-Host '    ==========================================================' -ForegroundColor Cyan
    Write-Host ''
    Write-Host '    This script captures your Oracle database credentials,'
    Write-Host '    encrypts them using Windows DPAPI, and saves them to:'
    Write-Host "      $VaultFile"
    Write-Host ''
    Write-Host '    Encryption is bound to YOUR Windows account on THIS machine.'
    Write-Host '    No one else can decrypt the vault file.'
    Write-Host ''
}

function Read-SecureInput {
    param(
        [string]$Prompt,
        [string]$Default = ''
    )
    if ($Default) {
        $input = Read-Host "$Prompt [default: $Default]"
        if ([string]::IsNullOrWhiteSpace($input)) { return $Default }
        return $input
    }
    else {
        $secure = Read-Host $Prompt -AsSecureString
        $bstr   = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
        try {
            return [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
        }
        finally {
            [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        }
    }
}

function Read-PlainInput {
    param(
        [string]$Prompt,
        [string]$Default = ''
    )
    if ($Default) {
        $input = Read-Host "$Prompt [default: $Default]"
        if ([string]::IsNullOrWhiteSpace($input)) { return $Default }
        return $input
    }
    return (Read-Host $Prompt)
}

function Protect-VaultData {
    param([hashtable]$Secrets)

    $json  = $Secrets | ConvertTo-Json -Depth 3
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)

    $encrypted = [System.Security.Cryptography.ProtectedData]::Protect(
        $bytes,
        $null,
        [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    )

    [System.IO.File]::WriteAllBytes($VaultFile, $encrypted)
}

# -- Main -----------------------------------------------------------------

Write-Banner

if (Test-Path $VaultFile) {
    Write-Host "  WARNING: Vault file already exists at $VaultFile" -ForegroundColor Yellow
    $overwrite = Read-Host '  Overwrite? (y/N)'
    if ($overwrite -notin @('y', 'Y', 'yes', 'Yes')) {
        Write-Host '  Aborted. Existing vault unchanged.' -ForegroundColor Yellow
        exit 0
    }
    Write-Host ''
}

$secrets = @{}

# -- Oracle: DC-PROD-CUST (Primary - used by 15+ KPI query modules) -------
Write-Host '  -- Oracle: DC-PROD-CUST (Production Customer DB) --' -ForegroundColor Green
$secrets['DC_PROD_CUST_HOST']     = Read-PlainInput   '    Host'     '192.168.247.59'
$secrets['DC_PROD_CUST_PORT']     = Read-PlainInput   '    Port'     '1521'
$secrets['DC_PROD_CUST_SERVICE']  = Read-PlainInput   '    Service'  'CUST1'
$secrets['DC_PROD_CUST_USER']     = Read-PlainInput   '    User'     'cbs_owner'
$secrets['DC_PROD_CUST_PASSWORD'] = Read-SecureInput   '    Password (hidden)'
Write-Host ''

# -- Oracle: DC-PROD-CTLG (Used by CBOL payment queries) ------------------
Write-Host '  -- Oracle: DC-PROD-CTLG (Production Catalog DB) --' -ForegroundColor Green
$secrets['DC_PROD_CTLG_HOST']     = Read-PlainInput   '    Host'     '192.168.247.57'
$secrets['DC_PROD_CTLG_PORT']     = Read-PlainInput   '    Port'     '1521'
$secrets['DC_PROD_CTLG_SERVICE']  = Read-PlainInput   '    Service'  'ctlg_svc'
$secrets['DC_PROD_CTLG_USER']     = Read-PlainInput   '    User'     'cbs_owner'
$secrets['DC_PROD_CTLG_PASSWORD'] = Read-SecureInput   '    Password (hidden)'
Write-Host ''

# -- Write vault -----------------------------------------------------------
Write-Host '  Encrypting and saving vault...' -ForegroundColor Yellow
Protect-VaultData -Secrets $secrets

# Try to lock down file permissions (may fail on domain-disconnected machines)
try {
    $acl = Get-Acl $VaultFile
    $acl.SetAccessRuleProtection($true, $false)
    $acl.Access | ForEach-Object { $acl.RemoveAccessRule($_) } | Out-Null
    $rule = New-Object System.Security.AccessControl.FileSystemAccessRule(
        [System.Security.Principal.WindowsIdentity]::GetCurrent().Name,
        'FullControl',
        'Allow'
    )
    $acl.AddAccessRule($rule)
    Set-Acl -Path $VaultFile -AclObject $acl
    Write-Host '  File permissions locked to current user.' -ForegroundColor DarkGray
}
catch {
    Write-Host '  Note: Could not restrict file permissions (domain trust issue).' -ForegroundColor Yellow
    Write-Host '  The vault file is still DPAPI-encrypted and safe.' -ForegroundColor Yellow
}

$keyCount = $secrets.Keys.Count
Write-Host ''
Write-Host '  ======================================================' -ForegroundColor Green
Write-Host '  Vault initialized successfully!' -ForegroundColor Green
Write-Host "  $keyCount secrets encrypted with Windows DPAPI" -ForegroundColor Green
Write-Host '  File: kpi-vault.dat' -ForegroundColor Green
Write-Host '' -ForegroundColor Green
Write-Host '  Use start-kpi.cmd to launch the application securely.' -ForegroundColor Green
Write-Host '  ======================================================' -ForegroundColor Green
Write-Host ''
