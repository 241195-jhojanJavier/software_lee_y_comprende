# TeamCity y despliegue continuo (sin Docker)

```
git push → GitHub → TeamCity (tu PC)
                     ├─ 1. Backend:  mvn clean verify
                     ├─ 2. Frontend: npm ci → pruebas → ng build
                     └─ 3. Desplegar (solo si 1 y 2 pasan)
                              ↓ SSH
                     Servidor Ubuntu: Nginx + API + Keycloak + MariaDB
```

Si la versión nueva no responde en el servidor, se restaura sola la anterior y TeamCity marca el despliegue en rojo.

| Archivo | Para qué sirve |
|---|---|
| `.teamcity/settings.kts` | El pipeline como código: pasos, orden y disparador |
| `despliegue/teamcity/instalar-teamcity.ps1` | Descarga TeamCity, comprueba su SHA-256 y lo deja en `C:\TeamCity` |
| `despliegue/teamcity/teamcity-iniciar.bat` / `teamcity-detener.bat` | Arrancar y detener TeamCity |
| `despliegue/teamcity/desplegar.ps1` | Paso de TeamCity que empaqueta y sube la versión |
| `despliegue/servidor/instalar.sh` | Prepara el servidor Ubuntu (una vez) |
| `despliegue/servidor/desplegar.sh` | Activa la versión en el servidor y vuelve atrás si falla |

## Quality Gate de SonarQube en el pipeline

Las configuraciones **1. Backend** y **2. Frontend** terminan con dos pasos que revisan la calidad:

1. **Analizar en SonarQube** (`sonar.qualitygate.wait=true`): falla si el Quality Gate de SonarQube no está en *Passed*.
2. **Quality Gate** (`despliegue/teamcity/verificar-calidad.ps1`): exige 0 bugs, 0 vulnerabilidades, 0 code smells, 0 hotspots,
   0 % de duplicación y cobertura ≥ 80 %.

Si falla, **3. Desplegar** no se ejecuta. Requiere SonarQube encendido (`sonar.url`, por defecto `http://localhost:9000`) y los tokens
`SONAR_TOKEN_BACKEND` y `SONAR_TOKEN_FRONTEND` como variables de usuario de Windows, que `teamcity-iniciar.bat` carga para el agente.
Más detalle en [ENTREGA_FINAL.md](../ENTREGA_FINAL.md).

## Parte A: TeamCity en tu PC

1. Ejecuta `despliegue\teamcity\teamcity-iniciar.bat` y abre http://localhost:8111.
2. En la primera pantalla confirma la carpeta de datos (`C:\TeamCity-datos`).
3. En la base de datos elige **Internal (HSQLDB)**. Es suficiente para el curso.
4. Acepta la licencia y crea tu usuario administrador.
5. En **Agents** comprueba que el agente aparezca conectado. La primera vez puede tardar unos minutos, porque se actualiza.

### Crear el proyecto

1. **New project** → **From a repository URL**.
2. URL: `https://github.com/241195-jhojanJavier/software_lee_y_comprende`. Es público, así que no necesita usuario ni contraseña.
3. TeamCity detecta `.teamcity/settings.kts`. Elige **importar la configuración sin sincronizar**, para poder cambiar los parámetros desde la web.
4. Deben aparecer **1. Backend**, **2. Frontend** y **3. Desplegar**.
5. Ejecuta **1. Backend** y **2. Frontend** con **Run**.

> `3. Desplegar` falla a propósito con «Falta el parametro servidor.host» hasta que completes la parte B.

## Parte B: servidor

1. En **tu PC**, crea la clave con la que TeamCity entrará al servidor. Deja la frase de contraseña vacía, porque TeamCity no puede escribirla:

   ```powershell
   ssh-keygen -t ed25519 -f "$env:USERPROFILE\.ssh\leeycomprende_deploy" -C teamcity
   ```

2. Copia al servidor **solo el archivo `.pub`** (cambia la ruta del `.pem` y el dominio):

   ```powershell
   scp -i "$env:USERPROFILE\.ssh\TU_CLAVE.pem" "$env:USERPROFILE\.ssh\leeycomprende_deploy.pub" azureuser@TU_DOMINIO:
   ```

3. Entra al servidor con tu `.pem` y ejecuta:

   ```bash
   git clone https://github.com/241195-jhojanJavier/software_lee_y_comprende.git
   cd software_lee_y_comprende
   sudo bash despliegue/servidor/instalar.sh TU_DOMINIO ~/leeycomprende_deploy.pub
   sudo certbot --nginx -d TU_DOMINIO
   ```

4. Las contraseñas nuevas están en el servidor: `sudo cat /etc/leeycomprende/secretos`.
   `CLAVE_ADMIN` es la del usuario `admin` y `CLAVE_CUENTAS` la de docentes y estudiantes. Ya no es `123456`.
5. En TeamCity: **proyecto → Edit → Parameters** → `servidor.host` = `TU_DOMINIO`, sin `https://`.
6. Ejecuta **3. Desplegar** y abre `https://TU_DOMINIO`.

Desde ahí, cada push a `main` se publica solo mientras TeamCity esté encendido.

## Comandos útiles en el servidor

```bash
systemctl status leeycomprende keycloak nginx mariadb
journalctl -u leeycomprende -n 100
readlink /opt/leeycomprende/actual        # versión publicada
```

## Límites que debes conocer

- **Base de datos:** el despliegue no ejecuta scripts SQL. Si agregas uno a `BD/`, ejecútalo a mano en el servidor **antes** del push.
- **Corte breve:** la API se reinicia en cada despliegue y no responde durante unos segundos.
- **TeamCity en tu PC:** el link sigue funcionando con la PC apagada, pero no se publican versiones nuevas.

## Cómo explicarlo

«Con cada push, TeamCity descarga el código de GitHub, compila y ejecuta 80 pruebas del backend y 134 del frontend. Los dos trabajos guardan sus artefactos: el `.jar` y la web compilada. Solo si ambos pasan, el tercer trabajo los sube por SSH y los activa. Si la versión nueva no responde, el servidor vuelve a la anterior.»

- **¿Dónde está la integración continua?** En *1. Backend* y *2. Frontend*.
- **¿Y el despliegue continuo?** En *3. Desplegar*: se dispara con el push, sin aprobación manual.
- **¿Por qué el pipeline está en código?** Porque se versiona junto al proyecto y se puede recrear en otro TeamCity.
