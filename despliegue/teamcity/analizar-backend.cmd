@echo off
rem Analiza el backend en SonarQube y espera el veredicto del Quality Gate. Uso: analizar-backend.cmd <url de SonarQube>
rem El token se toma de la variable de usuario SONAR_TOKEN_BACKEND (nunca se escribe en el pipeline).
set "SONAR_TOKEN=%SONAR_TOKEN_BACKEND%"
cd backend
call mvn -B org.sonarsource.scanner.maven:sonar-maven-plugin:5.9.0.7382:sonar -Dsonar.host.url=%1 -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=1500
exit /b %errorlevel%
