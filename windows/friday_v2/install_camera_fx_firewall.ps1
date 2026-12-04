$ErrorActionPreference = 'Stop'
$principal = [Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw 'Dieses Skript muss einmal in einer PowerShell als Administrator gestartet werden.'
}
$name = 'KM Flachau Camera FX 17303'
$existing = Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue
if (-not $existing) {
    New-NetFirewallRule -DisplayName $name -Direction Inbound -Action Allow -Protocol TCP -LocalPort 17303 -RemoteAddress LocalSubnet -Profile Any | Out-Null
}
Write-Host 'Port 17303/TCP ist für Geräte im lokalen Subnetz freigegeben.'
