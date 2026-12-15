# Segunda ronda: precisa el limite entre 150 y 275 usuarios.
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force k6\resultados-fino | Out-Null
Remove-Item k6\resultados-fino\* -ErrorAction SilentlyContinue
foreach ($vus in 100, 150, 200) {
    k6 run -e VUS=$vus -e SALIDA=k6/resultados-fino k6\carga.js
    Start-Sleep -Seconds 20
}
$tabla = "| Usuarios | Peticiones | Pet/s | Prom | p95 | Max | Max login | Max listar | Max ver | Max resultados | Errores | Cumple |`n|---|---|---|---|---|---|---|---|---|---|---|---|`n"
$tabla += (Get-ChildItem k6\resultados-fino\*.md | Sort-Object Name | ForEach-Object { Get-Content $_ -Encoding UTF8 }) -join "`n"
$tabla | Set-Content k6\resultados-fino\tabla.md -Encoding UTF8
Write-Host $tabla
