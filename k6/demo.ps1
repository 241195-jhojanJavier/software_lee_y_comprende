# Prueba corta de k6 para mostrar en vivo. Cambia solo el numero de usuarios.
#
#   .\k6\demo.ps1 -Usuarios 15                 contra produccion (Azure)
#   .\k6\demo.ps1 -Usuarios 20 -Entorno local  contra tu PC (backend y Keycloak encendidos)
#   .\k6\demo.ps1 -Usuarios 10 -Duracion 1m    mas tiempo con la carga completa
#
# Cada usuario virtual inicia sesion, lista lecturas, abre una lectura y consulta sus resultados.
# Solo LEE datos: no modifica nada. Criterio de exito: ninguna respuesta tarda mas de 3 s y menos de 1 % de errores.
param(
    [int]$Usuarios = 10,
    [ValidateSet('produccion', 'local')] [string]$Entorno = 'produccion',
    [string]$Duracion = '30s'
)
Set-Location (Split-Path $PSScriptRoot -Parent)
if (-not (Get-Command k6 -ErrorAction SilentlyContinue)) { $env:Path += ';C:\Users\javier\tools\k6' }
if (-not (Get-Command k6 -ErrorAction SilentlyContinue)) { Write-Host 'No se encontro k6.'; exit 1 }

$api = if ($Entorno -eq 'local') { 'http://localhost:8081/api' } else { 'https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api' }
New-Item -ItemType Directory -Force 'k6\resultados-demo' | Out-Null

Write-Host ''
Write-Host "Prueba de k6: $Usuarios usuarios simultaneos contra $Entorno ($api)" -ForegroundColor Cyan
Write-Host "Dura unos $([int]($Duracion -replace '\D','') + 40) segundos (30 s subiendo, $Duracion con la carga completa, 10 s bajando)."
Write-Host ''
k6 run -e VUS=$Usuarios -e API=$api -e DURACION=$Duracion -e SALIDA=k6/resultados-demo k6\carga.js
