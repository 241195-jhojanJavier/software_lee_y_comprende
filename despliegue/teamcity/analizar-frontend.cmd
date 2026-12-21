@echo off
rem Analiza el frontend en SonarQube y espera el veredicto del Quality Gate. Uso: analizar-frontend.cmd <url de SonarQube>
rem El token se toma de la variable de usuario SONAR_TOKEN_FRONTEND (nunca se escribe en el pipeline).
set "SONAR_TOKEN=%SONAR_TOKEN_FRONTEND%"
cd frontend
call npx --yes @sonar/scan -Dsonar.host.url=%1 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=1500
exit /b %errorlevel%
