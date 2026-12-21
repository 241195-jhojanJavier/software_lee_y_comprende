# Prueba de rendimiento y estres con k6: sube la carga por niveles y se detiene cuando deja de cumplir.
#
# Criterio de exito de cada nivel: NINGUNA respuesta tarda mas de 3 s y los errores son menos del 1 %.
# La prueba solo LEE datos (inicia sesion, lista lecturas, abre una lectura y consulta resultados): no modifica nada.
#
# Local:        .\k6\ejecutar.ps1
# Produccion:   .\k6\ejecutar.ps1 -Entorno produccion `
#                   -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api `
#                   -Niveles 10,25,50,100,150,200 -Salida k6\resultados-produccion `
#                   -SshHost leeycomprende-jhojan.chilecentral.cloudapp.azure.com
param(
    [string]$Entorno = 'local',
    [string]$Api = 'http://localhost:8081/api',
    # Usuarios simultaneos de cada nivel, separados por comas (se detiene en el primero que no cumple).
    [string]$Niveles = '10,25,50,100,150,200,300,400,500',
    [string]$Salida = 'k6\resultados',
    [string]$Clave = '123456',
    # Si se indica, tambien registra CPU y memoria del servidor remoto (por SSH, comando vmstat).
    [string]$SshHost = '',
    [string]$ClaveSsh = "$env:USERPROFILE\.ssh\leeycomprende_azure",
    [string]$UsuarioSsh = 'azureuser'
)
Set-Location (Split-Path $PSScriptRoot -Parent)
New-Item -ItemType Directory -Force $Salida | Out-Null
Remove-Item "$Salida\*" -ErrorAction SilentlyContinue
$salidaK6 = $Salida -replace '\\', '/'

# Monitor de recursos durante toda la prueba.
if ($SshHost) {
    $monitor = Start-Process ssh -PassThru -WindowStyle Hidden -RedirectStandardOutput "$Salida\recursos-servidor.txt" `
        -ArgumentList '-i', $ClaveSsh, '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes', "$UsuarioSsh@$SshHost", 'vmstat -t -n 5'
} else {
    # CPU y memoria de esta PC cada 5 s.
    $monitor = Start-Process powershell -PassThru -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', `
        '-File', "$PSScriptRoot\monitor-local.ps1", '-Archivo', "$((Resolve-Path $Salida).Path)\recursos-local.csv"
}

"Entorno: $Entorno | API: $Api | Inicio: $((Get-Date).ToString('s'))" | Set-Content "$Salida\entorno.txt" -Encoding UTF8
foreach ($vus in ($Niveles -split ',' | ForEach-Object { [int]$_.Trim() })) {
    $inicio = Get-Date
    k6 run -e VUS=$vus -e API=$Api -e CLAVE=$Clave -e SALIDA=$salidaK6 k6\carga.js
    $codigo = $LASTEXITCODE
    "$vus;$($inicio.ToString('s'));$((Get-Date).ToString('s'))" | Add-Content "$Salida\ventanas.csv" -Encoding UTF8
    if ($codigo -ne 0) { Write-Host "Con $vus usuarios ya no cumple."; break }
    Start-Sleep -Seconds 15
}
if ($monitor -and -not $monitor.HasExited) { Stop-Process -Id $monitor.Id -Force -ErrorAction SilentlyContinue }

$tabla = "| Usuarios | Peticiones | Pet/s | Prom ms | p95 ms | Max ms | Max login | Max listar | Max ver | Max resultados | Errores | Cumple |`n|---|---|---|---|---|---|---|---|---|---|---|---|`n"
$tabla += (Get-ChildItem "$Salida\*.md" | Where-Object { $_.Name -like 'nivel-*' } | Sort-Object Name | ForEach-Object { Get-Content $_ -Encoding UTF8 }) -join "`n"
$tabla | Set-Content "$Salida\tabla.md" -Encoding UTF8
Write-Host $tabla
