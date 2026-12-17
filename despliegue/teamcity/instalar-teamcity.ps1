# Descarga TeamCity desde JetBrains, comprueba que la descarga sea correcta y lo
# descomprime en C:\TeamCity. No necesita permisos de administrador ni Docker.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$version = '2026.3'
$destino = 'C:\TeamCity'
$url = "https://download.jetbrains.com/teamcity/TeamCity-$version.tar.gz"
$archivo = Join-Path $env:TEMP "TeamCity-$version.tar.gz"

if (Test-Path "$destino\bin\runAll.bat") { Write-Host "TeamCity ya esta en $destino."; exit 0 }
if ((Get-PSDrive C).Free -lt 8GB) { throw 'Se necesitan al menos 8 GB libres en C:.' }

Write-Host "Descargando TeamCity $version (1.7 GB). Puede tardar bastante..."
& curl.exe -fL --retry 3 -C - -o $archivo $url
if ($LASTEXITCODE -ne 0) { throw 'Fallo la descarga. Vuelve a ejecutar: continua donde se quedo.' }

$esperado = ((& curl.exe -fsSL "$url.sha256") -split '\s+')[0]
$obtenido = (Get-FileHash $archivo -Algorithm SHA256).Hash
if ($obtenido -ne $esperado) { Remove-Item $archivo; throw 'La descarga esta danada. Vuelve a ejecutar.' }

Write-Host 'Descomprimiendo...'
& "$env:SystemRoot\System32\tar.exe" -xzf $archivo -C 'C:\'
if ($LASTEXITCODE -ne 0) { throw 'No se pudo descomprimir.' }
Remove-Item $archivo
Write-Host "Listo. Ahora ejecuta teamcity-iniciar.bat"
