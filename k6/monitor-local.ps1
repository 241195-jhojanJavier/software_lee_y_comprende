# Registra el uso de CPU (%) y la memoria libre (MB) de esta PC cada 5 s. Lo inicia k6\ejecutar.ps1.
# Usa CIM porque no depende del idioma de Windows (los contadores de rendimiento si dependen).
param([Parameter(Mandatory)] [string]$Archivo)
while ($true) {
    $cpu = (Get-CimInstance Win32_PerfFormattedData_PerfOS_Processor -Filter "Name='_Total'").PercentProcessorTime
    $libre = [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
    Add-Content -Path $Archivo -Value ((Get-Date).ToString('s') + ';' + $cpu + ';' + $libre)
    Start-Sleep -Seconds 5
}
