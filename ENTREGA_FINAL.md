# Entrega final: Lee y Comprende

Aplicación publicada: **https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com**

| Requisito del docente | Estado | Evidencia |
|---|---|---|
| SonarQube en cero y cobertura > 80 % (backend y frontend) | Cumplido | [Sección 1](#1-sonarqube) |
| Reporte detallado de pruebas de rendimiento y estrés con k6 (local y producción) | Cumplido | [k6/Reporte_K6.docx](k6/Reporte_K6.docx) y [k6/REPORTE_K6.md](k6/REPORTE_K6.md) |
| CI/CD con revisión del Quality Gate (backend y frontend) | Cumplido | [Sección 3](#3-cicd-con-quality-gate-teamcity) |
| Backend y base de datos desplegados en Azure | Cumplido | [Sección 4](#4-despliegue-en-azure) |
| Keycloak (opcional: con NO-IP) | Cumplido, sin necesidad de NO-IP | [Sección 5](#5-keycloak) |

## 1. SonarQube

Medido con el código actual (análisis del 20 de diciembre de 2026):

| Métrica | Backend | Frontend |
|---|---|---|
| Bugs | 0 | 0 |
| Vulnerabilidades | 0 | 0 |
| Code smells | 0 | 0 |
| Security hotspots | 0 | 0 |
| Duplicación | 0 % | 0 % |
| **Cobertura** | **84,6 %** | **93,0 %** |
| Quality Gate | Passed | Passed |
| Pruebas automáticas | 80 | 134 |

Cómo verlo: encender SonarQube (`C:\sonarqube\bin\windows-x86-64\StartSonar.bat`), abrir http://localhost:9000/projects y entrar a
**Lee y Comprende - Backend** y **Lee y Comprende - Frontend**.

## 2. Pruebas de rendimiento y estrés (k6)

Reporte explicado, con tablas y gráficos: [k6/Reporte_K6.docx](k6/Reporte_K6.docx) (Word) y [k6/REPORTE_K6.md](k6/REPORTE_K6.md).

Resumen: **local** cumple hasta 300 usuarios simultáneos y **producción** también (300 en la repetición; 200 en la escalera completa).
Criterio: ninguna respuesta de más de 3 s y menos de 1 % de errores. Los niveles se limitaron a lo que la laptop puede generar.

## 3. CI/CD con Quality Gate (TeamCity)

```
git push → GitHub → TeamCity
   ├─ 1. Backend:  pruebas (80) → análisis en SonarQube → Quality Gate
   ├─ 2. Frontend: pruebas con cobertura (134) → análisis en SonarQube → Quality Gate → compilación
   └─ 3. Desplegar: solo si 1 y 2 pasan → publica en Azure (vuelve atrás si no responde)
```

El **Quality Gate** se revisa de dos formas en cada proyecto:

1. El análisis se envía con `sonar.qualitygate.wait=true`: espera el veredicto del Quality Gate de SonarQube y falla si no es *Passed*.
2. [despliegue/teamcity/verificar-calidad.ps1](despliegue/teamcity/verificar-calidad.ps1) consulta SonarQube y **exige**: 0 bugs, 0 vulnerabilidades,
   0 code smells, 0 security hotspots, 0 % de duplicación y cobertura ≥ 80 % sobre todo el código.

Si algo no se cumple, la configuración queda en rojo y **3. Desplegar no se ejecuta**.

Cómo mostrar que el Quality Gate bloquea (SonarQube encendido):

```powershell
$env:SONAR_TOKEN_BACKEND = [Environment]::GetEnvironmentVariable('SONAR_TOKEN_BACKEND','User')
powershell -File despliegue\teamcity\verificar-calidad.ps1 -Proyecto Lee-y-Comprende---Backend -VariableToken SONAR_TOKEN_BACKEND -CoberturaMinima 95
```

Con un mínimo de 95 % (mayor al real) el script falla y muestra el motivo; con el valor normal (80) pasa.

Requisitos para que el pipeline funcione: SonarQube encendido en `http://localhost:9000` y TeamCity iniciado con
[despliegue/teamcity/teamcity-iniciar.bat](despliegue/teamcity/teamcity-iniciar.bat), que carga los tokens de SonarQube desde las variables de usuario de Windows.

## 4. Despliegue en Azure

| Componente | Dónde |
|---|---|
| Backend (Spring Boot) | Máquina virtual de Azure (Ubuntu 24.04, 2 vCPU, 4 GB, Chile Central) |
| Base de datos (MariaDB) | La misma máquina virtual, sin acceso desde internet |
| Frontend (Angular) | Nginx en la misma máquina virtual, con HTTPS |
| Keycloak | La misma máquina virtual, sin acceso desde internet |

## 5. Keycloak

El inicio de sesión de la aplicación lo valida Keycloak (el backend verifica los tokens y toma el rol desde Keycloak).
Keycloak y su base de datos ya están desplegados dentro de la máquina virtual de Azure junto con el backend, por lo que **no hace falta NO-IP**
(esa opción era para quien dejara Keycloak en su PC).

## Antes de exponer (orden recomendado)

1. Conectar el cargador y cerrar programas que no se usen.
2. Encender SonarQube y esperar `SonarQube is operational`.
3. Ejecutar `despliegue\teamcity\teamcity-iniciar.bat` y esperar a que `http://localhost:8111` abra.
4. Abrir en el navegador: el link de la aplicación, TeamCity, SonarQube y el reporte de k6.
5. No repetir la escalera de k6: para una demostración basta `k6\ejecutar.ps1 -Entorno produccion -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api -Niveles 25 -Salida k6\resultados-demo`.
