# Instalador de NexusKM para la PC anfitriona de una organización.
# Se puede repetir sin perder datos ni contraseñas. Uso: instalar.cmd (doble clic) o
# powershell -ExecutionPolicy Bypass -File scripts/install.ps1 [-Share None|Private|Public] [-SkipWiki]
param(
    [ValidateSet('Ask', 'None', 'Private', 'Public')][string]$Share = 'Ask',
    [switch]$SkipWiki
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$utf8 = New-Object Text.UTF8Encoding $false
function Write-Step($text) { Write-Host "`n==> $text" -ForegroundColor Cyan }
# En PowerShell 5.1, redirigir stderr de un ejecutable con Stop lanza excepción; se comprueba solo el código de salida.
function Test-Native([scriptblock]$command) {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $command *> $null; $LASTEXITCODE -eq 0 } finally { $ErrorActionPreference = $previous }
}

Push-Location -LiteralPath $projectRoot
try {
    Write-Step '1/5 Requisitos'
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        throw 'Instala Docker Desktop (https://www.docker.com/products/docker-desktop/) y vuelve a ejecutar el instalador.'
    }
    if (-not (Test-Native { docker info --format '{{.ServerVersion}}' })) { throw 'Abre Docker Desktop, espera a que indique que está en ejecución y repite.' }
    if (-not (Test-Native { docker compose version })) { throw 'Se requiere Docker Compose v2 (incluido en Docker Desktop).' }
    Write-Host 'Docker y Compose disponibles.'

    Write-Step '2/5 Configuración, bases de datos y aplicación (la primera vez tarda unos minutos)'
    & (Join-Path $PSScriptRoot 'start.ps1')

    Write-Step '3/5 Wikis de repositorios (deepwiki-open, opcional)'
    $envPath = Join-Path $projectRoot '.env'
    $envText = [IO.File]::ReadAllText($envPath)
    $hasKey = $envText -match '(?m)^((OPENAI_API_KEY|GOOGLE_API_KEY|OPENROUTER_API_KEY)=\S+|DEEPWIKI_PROVIDER=ollama)'
    if (-not $SkipWiki -and -not $hasKey) {
        $answer = Read-Host '¿Activar wikis de repositorios? [1] Google Gemini (recomendado)  [2] OpenAI  [Enter] no'
        $provider = @{ '1' = 'google'; '2' = 'openai' }[$answer]
        if ($provider) {
            $variable = if ($provider -eq 'google') { 'GOOGLE_API_KEY' } else { 'OPENAI_API_KEY' }
            $key = [Net.NetworkCredential]::new('', (Read-Host $variable -AsSecureString)).Password
            if ($key) {
                $prefix = if ($envText.EndsWith("`n")) { '' } else { "`r`n" }
                $settings = "$variable=$key`r`nDEEPWIKI_PROVIDER=$provider`r`nDEEPWIKI_EMBEDDER_TYPE=$provider`r`n"
                [IO.File]::AppendAllText($envPath, $prefix + $settings, $utf8)
                $hasKey = $true
            }
        }
        # IA local sin costo: instala Ollama y define DEEPWIKI_PROVIDER=ollama y DEEPWIKI_EMBEDDER_TYPE=ollama en .env.
    }
    if ($hasKey -and -not $SkipWiki) {
        Write-Host 'Construyendo deepwiki-open; puede tardar varios minutos la primera vez.'
        docker compose --profile wiki up -d --build deepwiki
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar deepwiki-open. Revisa docker compose --profile wiki logs deepwiki.' }
    } else {
        Write-Host 'Omitido. Puedes activarlo después repitiendo el instalador.'
    }

    Write-Step '4/5 Contraseñas individuales'
    $credentials = Join-Path $projectRoot 'credenciales.local.txt'
    $lines = @(docker compose exec -T app python -m scripts.passwords --first-time)
    if ($LASTEXITCODE -ne 0) { throw 'No se pudieron asignar las contraseñas.' }
    if ($lines.Count) {
        [IO.File]::WriteAllLines($credentials, [string[]]$lines, $utf8)
        Write-Host "Contraseñas guardadas en $credentials. Entrégalas en privado y luego borra el archivo." -ForegroundColor Yellow
    } else {
        Write-Host 'Las contraseñas ya estaban asignadas; se conservan.'
    }

    Write-Step '5/5 Acceso para el resto de la organización (Tailscale)'
    $tailscaleReady = [bool](Get-Command tailscale -ErrorAction SilentlyContinue)
    if ($tailscaleReady) { $tailscaleReady = Test-Native { tailscale status } }
    if (-not $tailscaleReady) {
        Write-Host 'Tailscale no está instalado o sin sesión (https://tailscale.com/download, luego tailscale up). NexusKM queda solo en esta PC.'
    } else {
        $mode = $Share
        if ($mode -eq 'Ask') {
            $answer = Read-Host '¿Compartir? [1] privado (solo tu tailnet)  [2] público (presentación)  [Enter] no'
            $mode = @{ '1' = 'Private'; '2' = 'Public' }[$answer]
        }
        if ($mode -eq 'Private') { & (Join-Path $PSScriptRoot 'share.ps1') }
        elseif ($mode -eq 'Public') { & (Join-Path $PSScriptRoot 'share.ps1') -Public }
        else { Write-Host 'Sin compartir. Hazlo después con scripts/share.ps1.' }
    }

    $portLine = [IO.File]::ReadAllLines($envPath) | Where-Object { $_ -match '^APP_PORT=' } | Select-Object -First 1
    $applicationPort = if ($portLine) { ($portLine -split '=', 2)[1] } else { '58000' }
    Write-Host "`nNexusKM instalado. En esta PC: http://localhost:$applicationPort" -ForegroundColor Green
    if ($hasKey -and -not $SkipWiki) { Write-Host 'Wikis: Documentos > Wiki desde GitHub (también en http://localhost:53000).' }
    Write-Host 'Detener: scripts/stop.ps1 · Retirar acceso: scripts/unshare.ps1'
} finally {
    Pop-Location
}
