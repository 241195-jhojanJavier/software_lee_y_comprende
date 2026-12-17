# Empaqueta lo compilado por TeamCity, lo sube por SSH y lo activa en el servidor.
# Lo ejecuta la configuracion "3. Desplegar" (ver .teamcity/settings.kts).
param(
    [string]$Version,
    [string]$Servidor,
    [string]$Clave
)
$ErrorActionPreference = 'Stop'

function Stop-Deploy([string]$Mensaje) {
    Write-Host "##teamcity[buildProblem description='$Mensaje']"
    exit 1
}

if ($Version -notmatch '^\d+$') { Stop-Deploy 'El numero de version no es valido.' }
if (-not $Servidor) { Stop-Deploy 'Falta el parametro servidor.host: escribe el dominio del servidor en los parametros del proyecto.' }
if ($Servidor -notmatch '^[A-Za-z0-9][A-Za-z0-9.-]*$') { Stop-Deploy 'servidor.host debe ser solo el dominio, sin https ni barras.' }
if (-not (Test-Path -LiteralPath $Clave -PathType Leaf)) { Stop-Deploy 'No se encontro la clave SSH indicada en servidor.clave.' }

$paquete = Join-Path (Get-Location) 'paquete'
$jar = @(Get-ChildItem (Join-Path $paquete 'backend') -Filter '*.jar')
if ($jar.Count -ne 1) { Stop-Deploy "Se esperaba un solo .jar y hay $($jar.Count)." }
if (-not (Test-Path (Join-Path $paquete 'web\index.html'))) { Stop-Deploy 'Falta la compilacion de Angular (web/index.html).' }
Copy-Item $jar[0].FullName (Join-Path $paquete 'app.jar') -Force

$archivo = "lyc-$Version.tar.gz"
& "$env:SystemRoot\System32\tar.exe" -czf $archivo -C $paquete app.jar web
if ($LASTEXITCODE -ne 0) { Stop-Deploy 'No se pudo crear el paquete.' }

# BatchMode evita que espere una contrasena. accept-new guarda la identidad del
# servidor la primera vez y rechaza la conexion si despues cambia.
$opciones = @('-i', $Clave, '-o', 'BatchMode=yes', '-o', 'IdentitiesOnly=yes',
    '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ConnectTimeout=20')
$destino = "deploy@$Servidor"

Write-Host "Subiendo la version $Version a $Servidor..."
& scp.exe @opciones $archivo "${destino}:entrada/"
if ($LASTEXITCODE -ne 0) { Stop-Deploy 'No se pudo subir el paquete: revisa que el servidor este encendido y la clave sea correcta.' }

& ssh.exe @opciones $destino "sudo /usr/local/bin/lyc-desplegar $Version"
if ($LASTEXITCODE -ne 0) { Stop-Deploy "La version $Version no se pudo publicar. Revisa el registro de este paso." }

Remove-Item $archivo
Write-Host "##teamcity[buildStatus text='Version $Version publicada en https://$Servidor']"
