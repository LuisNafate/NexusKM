$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $projectRoot
$testExitCode = 1
# Proyecto Compose aparte con volúmenes vacíos: las pruebas no tocan los datos ni detienen la app de la organización.
$compose = @('compose', '-p', 'nexuskm-test', '-f', 'compose.yaml', '-f', 'compose.test.yaml')
try {
    $evidencePath = Join-Path $projectRoot 'docs/pruebas/evidencias'
    New-Item -ItemType Directory -Force -Path $evidencePath | Out-Null
    docker @compose run --rm --build --volume "${evidencePath}:/app/docs/pruebas/evidencias" app python -m pytest -q --junitxml=docs/pruebas/evidencias/pytest.xml
    $testExitCode = $LASTEXITCODE
} finally {
    docker @compose down -v --remove-orphans
    Pop-Location
}
if ($testExitCode -ne 0) { throw 'Las pruebas detectaron un problema. Revisa el resultado.' }
