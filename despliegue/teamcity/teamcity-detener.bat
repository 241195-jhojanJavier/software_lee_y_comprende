@echo off
set "JAVA_HOME=C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot"
set "TEAMCITY_DATA_PATH=C:\TeamCity-datos"
cd /d "C:\TeamCity\bin" || exit /b 1
rem Los scripts de TeamCity se llaman entre si desde la carpeta actual.
set "NoDefaultCurrentDirectoryInExePath="
call "C:\TeamCity\bin\runAll.bat" stop
pause
