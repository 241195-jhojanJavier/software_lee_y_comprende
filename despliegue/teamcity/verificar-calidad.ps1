# Quality Gate del proyecto: consulta SonarQube y hace fallar el pipeline si no se cumple.
#
# Exige, sobre TODO el codigo del proyecto (no solo el nuevo):
#   - bugs, vulnerabilidades, code smells y security hotspots: 0
#   - duplicacion de codigo: 0 %
#   - cobertura de pruebas: al menos 80 %
#   - y que el Quality Gate propio de SonarQube este en "OK"
#
# Uso (lo ejecuta TeamCity despues del analisis):
#   verificar-calidad.ps1 -Proyecto Lee-y-Comprende---Backend -VariableToken SONAR_TOKEN_BACKEND -Url http://localhost:9000
param(
    [Parameter(Mandatory)] [string]$Proyecto,
    [Parameter(Mandatory)] [string]$VariableToken,
    [string]$Url = 'http://localhost:9000',
    [double]$CoberturaMinima = 80
)
$ErrorActionPreference = 'Stop'

function Fallar([string]$mensaje) {
    Write-Host "##teamcity[buildProblem description='$($mensaje -replace "'", '|''')']"
    Write-Host "QUALITY GATE NO SUPERADO: $mensaje"
    exit 1
}

# El token se lee de una variable de entorno del agente: nunca aparece en el registro.
$token = [Environment]::GetEnvironmentVariable($VariableToken)
if (-not $token) { Fallar "No existe la variable de entorno $VariableToken en el agente (token de SonarQube)." }
$cabecera = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("${token}:")) }

try {
    $metricas = 'bugs,vulnerabilities,code_smells,security_hotspots,duplicated_lines_density,coverage,line_coverage,branch_coverage,ncloc'
    $medidas = Invoke-RestMethod -Headers $cabecera -TimeoutSec 60 `
        -Uri "$Url/api/measures/component?component=$Proyecto&metricKeys=$metricas"
    $estado = Invoke-RestMethod -Headers $cabecera -TimeoutSec 60 `
        -Uri "$Url/api/qualitygates/project_status?projectKey=$Proyecto"
} catch {
    Fallar "No se pudo consultar SonarQube en $Url (esta encendido y el proyecto $Proyecto existe?): $($_.Exception.Message)"
}

$v = @{}
foreach ($m in $medidas.component.measures) { $v[$m.metric] = [double]$m.value }
foreach ($k in 'bugs', 'vulnerabilities', 'code_smells', 'security_hotspots', 'duplicated_lines_density', 'coverage') {
    if (-not $v.ContainsKey($k)) { Fallar "SonarQube no devolvio la metrica '$k' para $Proyecto (falta el analisis o el informe de cobertura)." }
}

Write-Host ''
Write-Host "Resultado de SonarQube para $Proyecto"
Write-Host ('  Lineas de codigo ........ {0}' -f $v['ncloc'])
Write-Host ('  Bugs .................... {0}' -f $v['bugs'])
Write-Host ('  Vulnerabilidades ........ {0}' -f $v['vulnerabilities'])
Write-Host ('  Code smells ............. {0}' -f $v['code_smells'])
Write-Host ('  Security hotspots ....... {0}' -f $v['security_hotspots'])
Write-Host ('  Duplicacion ............. {0} %' -f $v['duplicated_lines_density'])
Write-Host ('  Cobertura total ......... {0} %' -f $v['coverage'])
Write-Host ('  Quality Gate de Sonar ... {0}' -f $estado.projectStatus.status)
Write-Host ''

foreach ($k in 'bugs', 'vulnerabilities', 'code_smells', 'security_hotspots', 'coverage', 'duplicated_lines_density') {
    Write-Host "##teamcity[buildStatisticValue key='sonar.$($Proyecto -replace '.*-', '').$k' value='$($v[$k])']"
}

$fallos = @()
if ($v['bugs'] -ne 0) { $fallos += "bugs = $($v['bugs']) (debe ser 0)" }
if ($v['vulnerabilities'] -ne 0) { $fallos += "vulnerabilidades = $($v['vulnerabilities']) (debe ser 0)" }
if ($v['code_smells'] -ne 0) { $fallos += "code smells = $($v['code_smells']) (debe ser 0)" }
if ($v['security_hotspots'] -ne 0) { $fallos += "security hotspots = $($v['security_hotspots']) (debe ser 0)" }
if ($v['duplicated_lines_density'] -ne 0) { $fallos += "duplicacion = $($v['duplicated_lines_density']) % (debe ser 0)" }
if ($v['coverage'] -lt $CoberturaMinima) { $fallos += "cobertura = $($v['coverage']) % (minimo $CoberturaMinima %)" }
if ($estado.projectStatus.status -ne 'OK') { $fallos += "el Quality Gate de SonarQube esta en $($estado.projectStatus.status)" }

if ($fallos.Count -gt 0) { Fallar ("${Proyecto}: " + ($fallos -join '; ')) }

Write-Host "##teamcity[buildStatus text='Quality Gate superado: 0 bugs, 0 vulnerabilidades, 0 code smells, cobertura $($v['coverage']) %']"
Write-Host 'QUALITY GATE SUPERADO'
