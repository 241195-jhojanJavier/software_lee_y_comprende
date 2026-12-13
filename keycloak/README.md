# Keycloak local (sin Docker)

Keycloak está instalado en `C:\keycloak-26.8.2`. Para iniciarlo, ejecuta (doble clic o desde una terminal):

```
keycloak\iniciar-keycloak.bat
```
Deja esa ventana abierta mientras uses la aplicación. Espera la línea `Listening on: http://localhost:8080`.
Luego arranca el backend (`mvn spring-boot:run`) y el frontend (`ng serve`) como siempre.
La consola de administración está en http://localhost:8080 (usuario `admin`, contraseña `admin`).

Si necesitas reinstalar: descomprime Keycloak, copia `lee-y-comprende-realm.json` a `data\import\` y ejecuta el .bat
(`--import-realm` solo importa la primera vez). Para empezar de cero borra `data\h2` de la carpeta de Keycloak.

Cuentas de prueba (contraseña **123456** para todas):

| Usuario | Rol | Grado |
|---|---|---|
| `admin` | Superadministrador | todos (no elige grado) |
| `docente.1` … `docente.5` | Docente | 1.º … 5.º (cada uno solo el suyo) |
| `g1.est1` … `g1.est5` (y `g2` … `g5`) | Estudiante | 1.º … 5.º (5 por grado) |
| `docente.demo`, `estudiante.1/3/5` | cuentas antiguas | (docente.demo no tiene grado y ya no puede ingresar) |

El docente elige su grado al ingresar; si no es el que tiene a cargo, el sistema lo rechaza. Solo ve, revisa y
califica a los estudiantes de ese grado. Los datos están en `BD/05_docentes_y_estudiantes_prueba.sql` (base) y en
el realm (Keycloak); el backend los enlaza por `username`.

Notas
- Variables del backend (opcionales): `KEYCLOAK_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`.
- El secreto `lyc-backend-secret-dev` es solo para desarrollo: cámbialo en producción (cliente `lyc-backend` → Credentials).
- El token dura 1 h (igual que el JWT anterior); se cambia en Realm settings → Tokens.
- Un docente creado desde la consola de Keycloak (con rol de realm `DOCENTE`) se registra solo en la base en su primer ingreso.

## Scripts de datos de prueba (carpeta BD/)
Ejecutar en orden sobre una base nueva, después de 01 al 04: `05_docentes_y_estudiantes_prueba.sql` (docentes por grado,
estudiantes y cambio de restricción) y `06_lecturas_por_grado.sql` (15 lecturas, solo una vez).
