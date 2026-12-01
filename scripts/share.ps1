# Publica NexusKM con Tailscale. Sin -Public: solo dispositivos de tu tailnet (uso privado en la organización).
# Con -Public: Funnel, URL HTTPS abierta a internet (presentaciones). Requiere haber iniciado sesión con tailscale up.
param([switch]$Public)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'start.ps1')
$portLine = Get-Content -LiteralPath (Join-Path $projectRoot '.env') | Where-Object { $_ -match '^APP_PORT=' } | Select-Object -First 1
$applicationPort = if ($portLine) { ($portLine -split '=', 2)[1] } else { '58000' }
$mode = if ($Public) { 'funnel' } else { 'serve' }
tailscale $mode --bg "localhost:$applicationPort"
if ($LASTEXITCODE -ne 0) { throw "Tailscale no pudo activar $mode. Ejecuta tailscale up y, para -Public, habilita HTTPS y Funnel en tu tailnet." }
tailscale $mode status
Write-Host 'Comparte la URL https://...ts.net anterior. Detén el acceso con scripts/unshare.ps1.'
