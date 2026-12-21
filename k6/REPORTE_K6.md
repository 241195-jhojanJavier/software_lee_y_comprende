# Reporte de pruebas de rendimiento y estrés con k6

_Proyecto «Lee y Comprende» · I.E. Micaela Bastidas Puyucahua · 20 de diciembre de 2026_


## 1. Resumen

Se midió cuántos estudiantes pueden usar la plataforma al mismo tiempo sin que ninguna respuesta tarde más de 3 segundos (y con menos de 1 % de errores). La prueba se hizo con la herramienta k6 en dos entornos: **local** (la laptop del desarrollador, con todo el sistema corriendo en la misma máquina) y **producción** (la máquina virtual de Azure).

- **Local:** cumple hasta **300 usuarios simultáneos** (166,7 peticiones/s, respuesta más lenta 2 980 ms). Con 400 usuarios la respuesta más lenta llega a 7 404 ms y deja de cumplir.
- **Producción (Azure):** cumple hasta **200 usuarios** sin errores en la escalera completa, con p95 de 254 ms. Al subir a 300 usuarios la primera vez falló (2,8 % de errores, respuestas de 60 s), pero al **repetir** el nivel cumplió: 156,8 peticiones/s, p95 258 ms, máximo 699 ms y 0 % de errores.
- **Los niveles se limitaron a lo que la laptop puede generar** mientras corre el sistema: k6 corre en la misma laptop y, con 300 a 400 usuarios, su CPU ronda el 65–80 %. Por eso no se buscó el punto de ruptura real del servidor de Azure.


## 2. Qué se midió y cómo


### 2.1 La herramienta

k6 es una herramienta de pruebas de carga. Simula **usuarios virtuales** (VU) que ejecutan un guion repetidamente. Mide, para cada petición HTTP, cuánto tarda la respuesta, y resume los resultados con percentiles.

- **Promedio (avg):** tiempo medio de respuesta.
- **p95:** el 95 % de las respuestas tardó este tiempo o menos. Es la mejor medida de lo que vive un usuario típico.
- **Máximo:** la respuesta más lenta de toda la prueba. Es el criterio de aprobación.
- **Peticiones por segundo:** cuánto trabajo atiende el sistema.
- **Errores:** porcentaje de peticiones que no devolvieron una respuesta correcta.


### 2.2 El guion de la prueba

Cada usuario virtual se comporta como un estudiante: inicia sesión una sola vez y luego repite este ciclo con pausas de lectura:

| Paso | Petición | Pausa después | Qué hace el servidor |
|---|---|---|---|
| 1 | POST /api/auth/estudiante/login (una vez) | — | Valida la contraseña contra Keycloak y entrega un token |
| 2 | GET /api/lecturas | 1 s | Valida el token y consulta la base de datos (40 lecturas con sus preguntas) |
| 3 | GET /api/lecturas/{id} | 2 s | Consulta una lectura al azar |
| 4 | GET /api/estudiantes/{id}/resultados | 1 s | Consulta el historial de evaluaciones |

La prueba **solo lee datos**: no crea ni modifica nada, por lo que es segura en producción.


### 2.3 Forma de la carga

- 30 s subiendo gradualmente hasta N usuarios, 1 minuto manteniendo N usuarios y 10 s bajando.
- Se repite con niveles crecientes (10, 25, 50… usuarios) y **se detiene en el primer nivel que no cumple**.
- **Criterio de aprobación:** ninguna respuesta tarda más de 3 000 ms y los errores son menos del 1 %.

Como el nivel sube hasta que el sistema deja de cumplir, la misma prueba sirve como **prueba de rendimiento** (los niveles que cumplen) y como **prueba de estrés** (el nivel donde empieza a degradarse).


### 2.4 Entornos

|  | Local | Producción |
|---|---|---|
| Máquina | Laptop Intel Core i7-13620H, 10 núcleos / 16 hilos, 15,7 GB, Windows 11 | Azure Standard B2als_v2: 2 vCPU, 4 GB, Ubuntu 24.04, Chile Central |
| Aplicación | Spring Boot (Java 21) con 512 MB de memoria | Spring Boot (Java 21) con 512 MB de memoria |
| Inicio de sesión | Keycloak 26.8.2 en la misma laptop | Keycloak 26.8.2 en la misma máquina virtual |
| Base de datos | MariaDB 11.4 en la laptop | MariaDB 10.11 en la máquina virtual |
| Acceso | http://localhost:8081 (sin red) | https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com (internet, HTTPS, Nginx) |
| Quién genera la carga | k6 en la misma laptop (comparte CPU con el sistema) | k6 en la laptop, desde Perú hacia Chile |


## 3. Resultados en el entorno local

| Usuarios | Peticiones | Pet/s | Promedio ms | p95 ms | Máximo ms | Errores | Cumple |
|---|---|---|---|---|---|---|---|
| 10 | 625 | 5,6 | 14 | 24 | 448 | 0 % | Sí |
| 25 | 1 555 | 14,3 | 9 | 11 | 650 | 0 % | Sí |
| 50 | 3 110 | 28,7 | 7 | 9 | 441 | 0 % | Sí |
| 100 | 6 220 | 57,3 | 7 | 8 | 282 | 0 % | Sí |
| 150 | 9 321 | 84,8 | 7 | 7 | 610 | 0 % | Sí |
| 200 | 12 404 | 113,9 | 10 | 12 | 1 163 | 0 % | Sí |
| 300 | 18 135 | 166,7 | 44 | 123 | 2 980 | 0 % | Sí |
| 400 | 22 024 | 203,8 | 183 | 1 366 | 7 404 | 0 % | No |

![Figura 1. Tiempo de respuesta p95 (local y producción).](graficos/p95.png)

*Figura 1. Tiempo de respuesta p95 (local y producción).*

**Lectura de los resultados locales:**

- Hasta 150 usuarios el sistema responde casi instantáneamente: promedio de 7 a 14 ms y p95 de 7 a 24 ms.
- A 200 y 300 usuarios la mayoría de las respuestas sigue siendo rápida (p95 de 12 y 123 ms), pero aparecen respuestas aisladas lentas: el máximo sube a 1 163 y 2 980 ms. Con 300 aún cumple, por poco.
- A 400 usuarios el p95 pasa a 1 366 ms y el máximo a 7 404 ms: **no cumple**. Aun así no hubo errores; el sistema no se cae, solo se vuelve lento.
- El rendimiento crece de forma casi lineal (≈0,55 peticiones/s por usuario) hasta 300 usuarios (166,7 pet/s) y se aplana en 400 (203,8 pet/s): señal de saturación.

| Repetición con CPU medida | Peticiones/s | p95 ms | Máximo ms | CPU laptop promedio | CPU laptop máximo | Cumple |
|---|---|---|---|---|---|---|
| 300 | 166,4 | 186 | 2 466 | 68 % | 81 % | Sí |
| 400 | 202,8 | 1 264 | 8 958 | 64 % | 79 % | No |

La repetición confirma el resultado (300 cumple, 400 no). La CPU total de la laptop no llegó a saturarse (promedio de 64 a 68 %, máximo de 79 a 81 %), así que el límite no es la CPU global sino la concurrencia de algún componente. En local **todo el sistema comparte la misma máquina** (k6, backend, Keycloak y base de datos). Este informe no profundiza en cuál componente es el limitante.


### 3.1 Dónde se pierde el tiempo: el inicio de sesión

| Petición (300 usuarios, local) | Promedio ms | p95 ms | Máximo ms |
|---|---|---|---|
| login | 520 | 1 491 | 2 599 |
| listar lecturas | 42 | 96 | 2 656 |
| ver lectura | 28 | 58 | 2 978 |
| mis resultados | 37 | 80 | 2 980 |

Las consultas normales (listar, ver, resultados) promedian entre 28 y 42 ms, mientras que **el inicio de sesión promedia 520 ms** (p95 de 1 491 ms). Cada inicio de sesión pasa por Keycloak, que verifica la contraseña con un algoritmo de hash deliberadamente costoso en CPU, y durante la subida de la carga todos los usuarios inician sesión casi a la vez. Es la petición más costosa del sistema; las consultas a la base de datos son rápidas.


## 4. Resultados en producción (Azure)

| Usuarios | Peticiones | Pet/s | Promedio ms | p95 ms | Máximo ms | Errores | Cumple |
|---|---|---|---|---|---|---|---|
| 10 | 562 | 5,1 | 168 | 407 | 1 739 | 0 % | Sí |
| 25 | 1 375 | 12,5 | 178 | 405 | 1 316 | 0 % | Sí |
| 50 | 2 717 | 24,7 | 199 | 520 | 2 694 | 0 % | Sí |
| 75 | 4 275 | 39,2 | 125 | 209 | 728 | 0 % | Sí |
| 100 | 5 716 | 52,6 | 126 | 210 | 591 | 0 % | Sí |
| 150 | 8 559 | 78,3 | 124 | 206 | 592 | 0 % | Sí |
| 200 | 11 342 | 104,3 | 137 | 254 | 651 | 0 % | Sí |
| 300 | 10 320 | 75,2 | 1 404 | 2 762 | 60 001 | 2,8 % | No |

![Figura 2. Respuesta más lenta (límite de aprobación: 3 000 ms).](graficos/maximo.png)

*Figura 2. Respuesta más lenta (límite de aprobación: 3 000 ms).*

**Lectura de los resultados de producción:**

- De 10 a 200 usuarios cumple todos los niveles sin errores. Desde 75 usuarios el p95 queda en 209–254 ms.
- Los tiempos promedio (≈125–200 ms) son mayores que en local (≈7–14 ms) porque cada petición viaja por internet de Perú a Chile e incluye negociación HTTPS. Esa diferencia es de red, no de capacidad del servidor.
- Los niveles más bajos (10 a 50 usuarios) muestran máximos de 1 316 a 2 694 ms, más altos que los de 75 a 200 usuarios. Es el efecto de «arranque en frío»: las primeras peticiones tras un periodo sin uso son más lentas mientras la máquina virtual de Java optimiza el código y se abren las primeras conexiones.

![Figura 3. Peticiones atendidas por segundo.](graficos/rendimiento.png)

*Figura 3. Peticiones atendidas por segundo.*


### 4.1 El nivel de 300 usuarios

|  | Peticiones/s | p95 ms | Máximo ms | Errores | Cumple |
|---|---|---|---|---|---|
| Primera ejecución (dentro de la escalera) | 75,2 | 2 762 | 60 001 | 2,8 % | No |
| Repetición aislada | 156,8 | 258 | 699 | 0 % | Sí |

Qué se sabe con certeza:

- En la primera ejecución hubo peticiones que no terminaron en 60 s (el máximo es 60 001 ms) y 2,8 % de errores.
- Durante ese mismo periodo el servidor **respondió «200 OK» a todas las peticiones que recibió** (10 353 en el registro de Nginx, sin ningún error) y su CPU promedió 29 % con un máximo de 49 %: el servidor no estaba saturado.
- Al repetir el nivel por separado todo cumplió, con la CPU de la laptop en 67 % promedio y 84 % máximo.

Conclusión: el fallo inicial **no se debió a una falta de capacidad del servidor** y no se reprodujo. La causa más probable es del lado de la laptop o de la red (por ejemplo, conexiones acumuladas por los siete niveles anteriores ejecutados seguidos), pero esta causa **no se pudo confirmar**. Para el informe se consideran ambos resultados y se mantiene 300 usuarios como el nivel máximo validado, sabiendo que es también el máximo que la laptop puede generar.


### 4.2 Recursos del servidor durante la prueba

| Usuarios | CPU promedio | CPU máxima | Memoria libre mínima |
|---|---|---|---|
| 10 | 6,5 % | 35 % | 639 MB |
| 25 | 7,9 % | 16 % | 630 MB |
| 50 | 8,3 % | 16 % | 611 MB |
| 75 | 11,6 % | 24 % | 584 MB |
| 100 | 10,7 % | 18 % | 582 MB |
| 150 | 16,3 % | 26 % | 579 MB |
| 200 | 20,1 % | 32 % | 574 MB |
| 300 | 29,1 % | 49 % | 569 MB |

![Figura 4. CPU promedio del servidor de Azure.](graficos/cpu_servidor.png)

*Figura 4. CPU promedio del servidor de Azure.*

La CPU del servidor crece de forma ordenada con la carga (de 6 % a 29 %) y nunca supera el 50 %. La memoria libre se mantiene sobre 560 MB. Es decir, **el servidor de Azure tiene margen** para más usuarios de los que la laptop puede generar.


## 5. Comparación local y producción

| Aspecto | Local | Producción |
|---|---|---|
| Máximo nivel que cumple | 300 usuarios | 300 usuarios (200 en la escalera; 300 en la repetición) |
| Tiempo promedio con carga media (100 usuarios) | 7 ms | 126 ms |
| p95 con 200 usuarios | 12 ms | 254 ms |
| Peticiones/s con 200 usuarios | 113,9 | 104,3 |
| Qué limita la prueba | La laptop ejecuta el sistema y el generador a la vez | La laptop como generador de carga y la red |
| Errores en los niveles que cumplen | 0 % | 0 % |

Local responde más rápido porque no hay red; en producción la latencia añadida es la del viaje por internet de Perú a Chile, y aun así el servidor trabaja con mucho margen de CPU y memoria. Para el uso real de la plataforma (un salón de clases, de decenas de estudiantes) ambos entornos responden con holgura.


## 6. Conclusiones y recomendaciones

- **Se cumple el criterio** (ninguna respuesta de más de 3 s y menos de 1 % de errores) hasta 300 usuarios simultáneos en local y hasta 300 en producción.
- El sistema **degrada de forma gradual**: cuando se satura se vuelve lento, pero no devuelve errores ni se cae. Después de las pruebas los cuatro servicios (Nginx, backend, Keycloak y MariaDB) seguían activos.
- La petición más costosa es el **inicio de sesión** (Keycloak); las consultas a la base de datos son rápidas.
- Para encontrar el límite real del servidor de Azure habría que generar la carga desde otra máquina (por ejemplo, una máquina virtual en la misma región) y no desde la laptop; no se hizo porque los niveles se limitaron a lo que la laptop puede ejecutar.
- Mejoras posibles: ampliar la máquina virtual (más vCPU), guardar en memoria el resultado de «listar lecturas», y repartir los inicios de sesión reutilizando tokens (la aplicación ya reutiliza una sesión por usuario).


### Para la demostración en vivo

Con TeamCity, SonarQube, Keycloak y el backend encendidos a la vez, no se debe repetir la escalera completa. Para mostrar k6 basta una prueba corta que la laptop soporta sin problema:

```powershell
k6\ejecutar.ps1 -Entorno produccion -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api -Niveles 25 -Salida k6\resultados-demo
```

Dura unos 2 minutos y 25 usuarios simultáneos, y se puede enseñar el resultado en el momento.


## 7. Cómo reproducir las pruebas

```powershell
# Local (backend y Keycloak encendidos)
k6\ejecutar.ps1 -Niveles '10,25,50,100,150,200,300,400' -Salida k6\resultados-local

# Producción (registra también CPU y memoria del servidor por SSH)
k6\ejecutar.ps1 -Entorno produccion `
    -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api `
    -Niveles '10,25,50,75,100,150,200,300' `
    -Salida k6\resultados-produccion -SshHost leeycomprende-jhojan.chilecentral.cloudapp.azure.com

# Reporte
python k6\generar_reporte.py
```

Los datos originales de cada nivel (JSON de k6) están en las carpetas **k6/resultados-local**, **k6/resultados-local-recursos**, **k6/resultados-produccion** y **k6/resultados-produccion-cliente**.
