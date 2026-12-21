@echo off
rem Arranca TeamCity (servidor + un agente) sin Docker. Panel: http://localhost:8111
set "TC_HOME=C:\TeamCity"
set "TEAMCITY_DATA_PATH=C:\TeamCity-datos"
set "TEAMCITY_SERVER_MEM_OPTS=-Xmx1100m"
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot"
if not exist "%TC_HOME%\bin\runAll.bat" (
  echo TeamCity no esta instalado. Ejecuta antes instalar-teamcity.ps1
  pause
  exit /b 1
)
rem Tokens de SonarQube (variables de usuario de Windows): el agente los usa en el Quality Gate.
for %%V in (SONAR_TOKEN_BACKEND SONAR_TOKEN_FRONTEND) do (
  for /f "tokens=2,*" %%a in ('reg query "HKCU\Environment" /v %%V 2^>nul ^| findstr /i "%%V"') do set "%%V=%%b"
)
cd /d "%TC_HOME%\bin"
rem Los scripts de TeamCity se llaman entre si desde la carpeta actual.
set "NoDefaultCurrentDirectoryInExePath="
call "C:\TeamCity\bin\runAll.bat" start
echo.
echo Abre http://localhost:8111 (el primer arranque tarda unos minutos).
pause
