# Sube la carga por niveles y se detiene cuando deja de cumplir los 3 s. Ejecutar: .\k6\ejecutar.ps1
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force k6\resultados | Out-Null
Remove-Item k6\resultados\* -ErrorAction SilentlyContinue

foreach ($vus in 10, 25, 50, 100, 150, 200, 300, 400, 500) {
    k6 run -e VUS=$vus k6\carga.js
    if ($LASTEXITCODE -ne 0) { Write-Host "Con $vus usuarios ya no cumple."; break }
    Start-Sleep -Seconds 15
}

$tabla = "| Usuarios | Peticiones | Pet/s | Promedio ms | p95 ms | Máximo ms | Errores | Cumple |`n|---|---|---|---|---|---|---|---|`n"
$tabla += (Get-ChildItem k6\resultados\*.md | Sort-Object Name | ForEach-Object { Get-Content $_ -Encoding UTF8 }) -join "`n"
$tabla | Set-Content k6\resultados\tabla.md -Encoding UTF8
Write-Host $tabla
