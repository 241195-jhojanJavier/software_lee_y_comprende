import jetbrains.buildServer.configs.kotlin.*
import jetbrains.buildServer.configs.kotlin.buildFeatures.XmlReport
import jetbrains.buildServer.configs.kotlin.buildFeatures.xmlReport
import jetbrains.buildServer.configs.kotlin.buildSteps.maven
import jetbrains.buildServer.configs.kotlin.buildSteps.script
import jetbrains.buildServer.configs.kotlin.triggers.vcs

/*
 * Pipeline de Lee y Comprende: Backend + Frontend -> Desplegar.
 * Cada push a main ejecuta las pruebas y, solo si todo pasa, publica en el servidor.
 */
version = "2026.03"

project {
    params {
        text("servidor.host", "", label = "Servidor", description = "Dominio del servidor, p. ej. leeycomprende.eastus.cloudapp.azure.com", allowEmpty = true)
        text("servidor.clave", "%env.USERPROFILE%\\.ssh\\leeycomprende_deploy", label = "Clave SSH", description = "Ruta de la clave privada del usuario deploy en esta PC", allowEmpty = true)
    }
    buildType(Backend)
    buildType(Frontend)
    buildType(Desplegar)
    buildTypesOrder = arrayListOf(Backend, Frontend, Desplegar)
}

object Backend : BuildType({
    name = "1. Backend"
    description = "Compila la API y ejecuta sus pruebas (cobertura minima 80 %)"
    artifactRules = "backend/target/lee-y-comprende-api-*.jar => backend"

    vcs { root(DslContext.settingsRoot) }
    steps {
        maven {
            name = "Compilar y probar"
            goals = "clean verify"
            pomLocation = "backend/pom.xml"
            runnerArgs = "-B"
        }
    }
})

object Frontend : BuildType({
    name = "2. Frontend"
    description = "Prueba y compila Angular"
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
            scriptContent = "call npx ng test --watch=false --reporters=default --reporters=junit --output-file=resultados/junit.xml"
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
