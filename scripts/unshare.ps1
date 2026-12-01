# Retira el acceso por Tailscale (serve y funnel). Los servicios locales siguen activos.
$ErrorActionPreference = 'Stop'
tailscale funnel reset
tailscale serve reset
if ($LASTEXITCODE -ne 0) { throw 'Tailscale no pudo retirar la publicación.' }
Write-Host 'NexusKM ya no se publica por Tailscale.'
