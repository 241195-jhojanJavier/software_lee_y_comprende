import jetbrains.buildServer.configs.kotlin.*
import jetbrains.buildServer.configs.kotlin.buildFeatures.XmlReport
import jetbrains.buildServer.configs.kotlin.buildFeatures.xmlReport
import jetbrains.buildServer.configs.kotlin.buildSteps.maven
import jetbrains.buildServer.configs.kotlin.buildSteps.script
import jetbrains.buildServer.configs.kotlin.triggers.vcs

/*
 * Pipeline de Lee y Comprende: Backend + Frontend -> Desplegar.
 * Cada push a main ejecuta las pruebas y el Quality Gate de SonarQube (0 problemas y
 * cobertura >= 80 %) y, solo si todo pasa, publica en el servidor.
 */
version = "2026.03"

project {
    params {
        text("servidor.host", "", label = "Servidor", description = "Dominio del servidor, p. ej. leeycomprende.eastus.cloudapp.azure.com", allowEmpty = true)
        text("servidor.clave", "%env.USERPROFILE%\\.ssh\\leeycomprende_deploy", label = "Clave SSH", description = "Ruta de la clave privada del usuario deploy en esta PC", allowEmpty = true)
        text("sonar.url", "http://localhost:9000", label = "SonarQube", description = "Direccion de SonarQube para el Quality Gate", allowEmpty = false)
    }
    buildType(Backend)
    buildType(Frontend)
    buildType(Desplegar)
    buildTypesOrder = arrayListOf(Backend, Frontend, Desplegar)
}

object Backend : BuildType({
    name = "1. Backend"
    description = "Compila la API, ejecuta sus pruebas y revisa el Quality Gate de SonarQube"
    artifactRules = "backend/target/lee-y-comprende-api-*.jar => backend"

    vcs { root(DslContext.settingsRoot) }
    steps {
        maven {
            name = "Compilar y probar"
            goals = "clean verify"
            pomLocation = "backend/pom.xml"
            runnerArgs = "-B"
        }
        script {
            name = "Analizar en SonarQube"
            scriptContent = """
                set "SONAR_TOKEN=%SONAR_TOKEN_BACKEND%"
                cd backend
                call mvn -B org.sonarsource.scanner.maven:sonar-maven-plugin:5.9.0.7382:sonar -Dsonar.host.url=%sonar.url% -Dsonar.qualitygate.wait=true
            """.trimIndent()
        }
        script {
            name = "Quality Gate (0 problemas y cobertura >= 80 %)"
            scriptContent = """
                powershell -NoProfile -ExecutionPolicy Bypass -File despliegue\teamcity\verificar-calidad.ps1 -Proyecto Lee-y-Comprende---Backend -VariableToken SONAR_TOKEN_BACKEND -Url %sonar.url%
            """.trimIndent()
        }
    }
})

object Frontend : BuildType({
    name = "2. Frontend"
    description = "Prueba, compila Angular y revisa el Quality Gate de SonarQube"
    artifactRules = "frontend/dist/lee-y-comprende/browser/** => web"

    vcs { root(DslContext.settingsRoot) }
    steps {
        script {
            name = "Instalar dependencias"
            workingDir = "frontend"
            scriptContent = "call npm ci --no-audit --no-fund"
        }
        script {
            name = "Pruebas"
            workingDir = "frontend"
            scriptContent = "call npx ng test --watch=false --coverage --reporters=default --reporters=junit --output-file=resultados/junit.xml"
        }
        script {
            name = "Analizar en SonarQube"
            workingDir = "frontend"
            scriptContent = """
                set "SONAR_TOKEN=%SONAR_TOKEN_FRONTEND%"
                call npx --yes @sonar/scan -Dsonar.host.url=%sonar.url% -Dsonar.qualitygate.wait=true
            """.trimIndent()
        }
        script {
            name = "Quality Gate (0 problemas y cobertura >= 80 %)"
            scriptContent = """
                powershell -NoProfile -ExecutionPolicy Bypass -File despliegue\teamcity\verificar-calidad.ps1 -Proyecto Lee-y-Comprende---Frontend -VariableToken SONAR_TOKEN_FRONTEND -Url %sonar.url%
            """.trimIndent()
        }
        script {
            name = "Compilar para produccion"
            workingDir = "frontend"
            scriptContent = "call npm run build"
        }
    }
    features {
        xmlReport {
            reportType = XmlReport.XmlReportType.JUNIT
            rules = "+:frontend/resultados/junit.xml"
        }
    }
})

object Desplegar : BuildType({
    name = "3. Desplegar"
    description = "Publica en el servidor la version que paso las pruebas"
    type = BuildTypeSettings.Type.DEPLOYMENT
    maxRunningBuilds = 1

    vcs { root(DslContext.settingsRoot) }
    steps {
        script {
            name = "Publicar en el servidor"
            scriptContent = """
                powershell -NoProfile -ExecutionPolicy Bypass -File despliegue\teamcity\desplegar.ps1 -Version "%build.counter%" -Servidor "%servidor.host%" -Clave "%servidor.clave%"
            """.trimIndent()
        }
    }
    triggers {
        vcs { branchFilter = "+:<default>" }
    }
    dependencies {
        dependency(Backend) {
            snapshot { onDependencyFailure = FailureAction.FAIL_TO_START }
            artifacts {
                cleanDestination = true
                artifactRules = "backend/*.jar => paquete/backend"
            }
        }
        dependency(Frontend) {
            snapshot { onDependencyFailure = FailureAction.FAIL_TO_START }
            artifacts {
                cleanDestination = true
                artifactRules = "web/** => paquete/web"
            }
        }
    }
})
