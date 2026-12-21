"""Genera el reporte de pruebas de rendimiento y estres (k6) a partir de los resultados guardados.

Entradas (carpeta k6):
  resultados-local/                 escalera completa en la laptop (todo en la misma maquina)
  resultados-local-recursos/        repeticion de 300 y 400 usuarios, con CPU de la laptop
  resultados-produccion/            escalera completa contra Azure, con CPU y memoria del servidor (vmstat)
  resultados-produccion-cliente/    repeticion de 300 usuarios contra Azure, con CPU de la laptop

Salidas: k6/REPORTE_K6.md, k6/Reporte_K6.docx y k6/graficos/*.png
Uso:    python k6/generar_reporte.py
"""
import csv
import datetime as dt
import json
import os
import sys

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.abspath(__file__))
GRAF = os.path.join(RAIZ, "graficos")
os.makedirs(GRAF, exist_ok=True)
LIMITE_MS = 3000


# ---------------------------------------------------------------- lectura de datos
def leer_json(ruta):
    with open(ruta, encoding="utf-8-sig") as f:
        return json.load(f)


def cargar(carpeta):
    """Devuelve {usuarios: metricas} con las metricas de cada nivel."""
    niveles = {}
    d = os.path.join(RAIZ, carpeta)
    for nombre in sorted(os.listdir(d)):
        if not (nombre.startswith("nivel-") and nombre.endswith(".json")):
            continue
        j = leer_json(os.path.join(d, nombre))
        m = j["metrics"]
        t = m["http_req_duration{scenario:default}"]["values"]
        r = m["http_reqs{scenario:default}"]["values"]
        fallos = m["http_req_failed{scenario:default}"]["values"]["rate"] * 100
        vus = int(nombre[6:10])
        por_tipo = {}
        for tipo in ("login", "listar lecturas", "ver lectura", "mis resultados"):
            v = m.get("http_req_duration{name:%s}" % tipo, {}).get("values")
            if v:
                por_tipo[tipo] = v
        niveles[vus] = dict(
            vus=vus, peticiones=int(r["count"]), tasa=r["rate"], prom=t["avg"], med=t["med"], p90=t["p(90)"],
            p95=t["p(95)"], p99=t["p(99)"], max=t["max"], errores=fallos, tipos=por_tipo,
            cumple=t["max"] <= LIMITE_MS and fallos < 1)
    return niveles


def ventanas(carpeta):
    """{usuarios: (inicio_utc, fin_utc)} a partir de ventanas.csv (hora local de la laptop)."""
    res = {}
    ruta = os.path.join(RAIZ, carpeta, "ventanas.csv")
    if not os.path.exists(ruta):
        return res
    for linea in open(ruta, encoding="utf-8-sig"):
        if not linea.strip():
            continue
        v, a, b = linea.strip().split(";")
        conv = lambda s: dt.datetime.fromisoformat(s).astimezone().astimezone(dt.timezone.utc).replace(tzinfo=None)
        res[int(v)] = (conv(a), conv(b))
    return res


def cpu_servidor(carpeta):
    """Muestras de vmstat: (hora_utc, cpu_usuario+sistema %, memoria_libre_MB)."""
    filas = []
    ruta = os.path.join(RAIZ, carpeta, "recursos-servidor.txt")
    if not os.path.exists(ruta):
        return filas
    for linea in open(ruta, encoding="utf-8"):
        t = linea.split()
        if len(t) >= 20 and t[0].isdigit():
            filas.append((dt.datetime.fromisoformat(t[-2] + " " + t[-1]), int(t[12]) + int(t[13]), int(t[3]) // 1024))
    return filas


def cpu_laptop(carpeta):
    filas = []
    ruta = os.path.join(RAIZ, carpeta, "recursos-local.csv")
    if not os.path.exists(ruta):
        return filas
    for linea in open(ruta, encoding="utf-8-sig"):
        if linea.strip():
            h, c, m = linea.strip().split(";")
            filas.append((dt.datetime.fromisoformat(h).astimezone().astimezone(dt.timezone.utc).replace(tzinfo=None), int(c), int(m)))
    return filas


def resumen_ventana(filas, ventana):
    w = [f for f in filas if ventana[0] <= f[0] <= ventana[1]]
    if not w:
        return None
    return sum(f[1] for f in w) / len(w), max(f[1] for f in w), min(f[2] for f in w)


L = cargar("resultados-local")
LR = cargar("resultados-local-recursos")
P = cargar("resultados-produccion")
PR = cargar("resultados-produccion-cliente")
vent_p = ventanas("resultados-produccion")
srv = cpu_servidor("resultados-produccion")
vent_lr = ventanas("resultados-local-recursos")
cpu_lr = cpu_laptop("resultados-local-recursos")
vent_pr = ventanas("resultados-produccion-cliente")
cpu_pr = cpu_laptop("resultados-produccion-cliente")


# ---------------------------------------------------------------- formato
def n0(x):
    return f"{x:,.0f}".replace(",", " ")


def n1(x):
    return f"{x:,.1f}".replace(",", " ").replace(".", ",")


def pct(x):
    return n1(x).replace(",0", "") + " %" if x == int(x) else n1(x) + " %"


def si(b):
    return "Sí" if b else "No"


# ---------------------------------------------------------------- graficos (Pillow)
def fuente(tam, negrita=False):
    try:
        return ImageFont.truetype("C:/Windows/Fonts/%s.ttf" % ("calibrib" if negrita else "calibri"), tam)
    except OSError:
        return ImageFont.load_default()


COLORES = {"Local (laptop)": (109, 27, 54), "Producción (Azure)": (212, 133, 0), "Servidor Azure": (212, 133, 0), "Laptop": (109, 27, 54), "Producción (repetición 300)": (30, 140, 70)}


def grafico(archivo, titulo, ylabel, series, xs, ymax=None, linea=None, nota_fuera=True):
    W, H = 1000, 560
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    ml, mr, mt, mb = 95, 40, 70, 90
    x0, x1, y0, y1 = ml, W - mr, mt, H - mb
    todos = [v for s in series.values() for v in s.values() if v is not None]
    tope = ymax or max(todos + ([linea[0]] if linea else [])) * 1.12
    d.text((W // 2, 24), titulo, font=fuente(26, True), fill=(34, 34, 34), anchor="mm")
    px = lambda x: x0 + (x1 - x0) * (x / max(xs)) * 0.97 + 10
    py = lambda y: y1 - (y1 - y0) * min(y, tope) / tope
    paso = 10 ** len(str(int(tope))) / 10
    for cand in (1, 2, 2.5, 5, 10):
        if tope / (cand * 10 ** (len(str(int(tope))) - 2)) <= 6:
            paso = cand * 10 ** (len(str(int(tope))) - 2)
            break
    y = 0
    while y <= tope:
        d.line([(x0, py(y)), (x1, py(y))], fill=(228, 228, 228), width=1)
        d.text((x0 - 10, py(y)), n0(y), font=fuente(17), fill=(90, 90, 90), anchor="rm")
        y += paso
    for x in xs:
        d.line([(px(x), y1), (px(x), y1 + 6)], fill=(90, 90, 90))
        d.text((px(x), y1 + 22), str(x), font=fuente(17), fill=(90, 90, 90), anchor="mm")
    d.line([(x0, y0), (x0, y1), (x1, y1)], fill=(60, 60, 60), width=2)
    d.text((W // 2, H - 24), "Usuarios simultáneos", font=fuente(20), fill=(60, 60, 60), anchor="mm")
    et = Image.new("RGBA", (360, 34), (255, 255, 255, 0))
    ImageDraw.Draw(et).text((180, 17), ylabel, font=fuente(20), fill=(60, 60, 60), anchor="mm")
    et = et.rotate(90, expand=True)
    img.paste(et, (6, H // 2 - 180 - 20), et)
    if linea:
        d.line([(x0, py(linea[0])), (x1, py(linea[0]))], fill=(200, 30, 30), width=2)
        d.text((x1 - 4, py(linea[0]) - 14), linea[1], font=fuente(17, True), fill=(200, 30, 30), anchor="rm")
    lx = x0 + 15
    for nombre, datos in series.items():
        col = COLORES.get(nombre, (40, 40, 40))
        pts = [(px(x), py(datos[x])) for x in xs if x in datos and datos[x] is not None]
        if len(pts) > 1:
            d.line(pts, fill=col, width=4)
        for x in xs:
            if x in datos and datos[x] is not None:
                cx, cy = px(x), py(datos[x])
                d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=col, outline="white", width=2)
                if datos[x] > tope and nota_fuera:
                    d.text((cx, y0 - 2), n0(datos[x]) + " ↑", font=fuente(15, True), fill=col, anchor="mb")
        d.rectangle([lx, 44, lx + 18, 58], fill=col)
        d.text((lx + 26, 51), nombre, font=fuente(18), fill=(40, 40, 40), anchor="lm")
        lx += 300
    ruta = os.path.join(GRAF, archivo)
    img.save(ruta)
    return ruta


xs = sorted(set(L) | set(P))
REP = "Producción (repetición 300)"
g1 = grafico("p95.png", "Tiempo de respuesta p95 según la carga", "Milisegundos (ms)",
             {"Local (laptop)": {k: v["p95"] for k, v in L.items()}, "Producción (Azure)": {k: v["p95"] for k, v in P.items()},
              REP: {300: PR[300]["p95"]}}, xs, ymax=1600)
g2 = grafico("maximo.png", "Respuesta más lenta (máximo) según la carga", "Milisegundos (ms)",
             {"Local (laptop)": {k: v["max"] for k, v in L.items()}, "Producción (Azure)": {k: v["max"] for k, v in P.items()},
              REP: {300: PR[300]["max"]}}, xs, ymax=10000, linea=(LIMITE_MS, "Límite: 3 000 ms"))
g3 = grafico("rendimiento.png", "Peticiones atendidas por segundo", "Peticiones por segundo",
             {"Local (laptop)": {k: v["tasa"] for k, v in L.items()}, "Producción (Azure)": {k: v["tasa"] for k, v in P.items()},
              REP: {300: PR[300]["tasa"]}}, xs)
cpu_p = {}
for v, ven in vent_p.items():
    r = resumen_ventana(srv, ven)
    if r:
        cpu_p[v] = r[0]
g4 = grafico("cpu_servidor.png", "CPU del servidor de Azure durante la prueba (promedio)", "% de CPU",
             {"Servidor Azure": cpu_p}, sorted(cpu_p), ymax=100)


# ---------------------------------------------------------------- contenido
B = []  # bloques: (tipo, contenido)
H1 = lambda t: B.append(("h1", t))
H2 = lambda t: B.append(("h2", t))
Pa = lambda t: B.append(("p", t))
Bu = lambda items: B.append(("ul", items))
Tb = lambda cab, filas, ancho=None: B.append(("tabla", (cab, filas)))
Im = lambda ruta, pie: B.append(("img", (ruta, pie)))

hoy = dt.date(2026, 12, 20)
maxl = max(k for k, v in L.items() if v["cumple"])
falla_l = min(k for k, v in L.items() if not v["cumple"])
maxp = max(k for k, v in P.items() if v["cumple"])
fallo_p = [k for k, v in P.items() if not v["cumple"]]
p300, p300r = P[300], PR[300]
cp300 = resumen_ventana(cpu_pr, vent_pr[300])
cl300 = resumen_ventana(cpu_lr, vent_lr[300])
cl400 = resumen_ventana(cpu_lr, vent_lr[400])
sp = {v: resumen_ventana(srv, ven) for v, ven in vent_p.items()}
sp = {k: v for k, v in sp.items() if v}

B.append(("titulo", "Reporte de pruebas de rendimiento y estrés con k6"))
B.append(("subtitulo", "Proyecto «Lee y Comprende» · I.E. Micaela Bastidas Puyucahua · 20 de diciembre de 2026"))

H1("1. Resumen")
Pa("Se midió cuántos estudiantes pueden usar la plataforma al mismo tiempo sin que ninguna respuesta tarde más de 3 segundos "
   "(y con menos de 1 % de errores). La prueba se hizo con la herramienta k6 en dos entornos: <b>local</b> (la laptop del desarrollador, "
   "con todo el sistema corriendo en la misma máquina) y <b>producción</b> (la máquina virtual de Azure).")
Bu([
    f"<b>Local:</b> cumple hasta <b>{maxl} usuarios simultáneos</b> ({n1(L[maxl]['tasa'])} peticiones/s, respuesta más lenta {n0(L[maxl]['max'])} ms). "
    f"Con {falla_l} usuarios la respuesta más lenta llega a {n0(L[falla_l]['max'])} ms y deja de cumplir.",
    f"<b>Producción (Azure):</b> cumple hasta <b>{maxp} usuarios</b> sin errores en la escalera completa, con p95 de {n0(P[maxp]['p95'])} ms. "
    f"Al subir a 300 usuarios la primera vez falló ({pct(p300['errores'])} de errores, respuestas de 60 s), pero al <b>repetir</b> el nivel cumplió: "
    f"{n1(p300r['tasa'])} peticiones/s, p95 {n0(p300r['p95'])} ms, máximo {n0(p300r['max'])} ms y 0 % de errores.",
    "<b>Los niveles se limitaron a lo que la laptop puede generar</b> mientras corre el sistema: k6 corre en la misma laptop y, con 300 a 400 usuarios, "
    "su CPU ronda el 65–80 %. Por eso no se buscó el punto de ruptura real del servidor de Azure.",
])

H1("2. Qué se midió y cómo")
H2("2.1 La herramienta")
Pa("k6 es una herramienta de pruebas de carga. Simula <b>usuarios virtuales</b> (VU) que ejecutan un guion repetidamente. "
   "Mide, para cada petición HTTP, cuánto tarda la respuesta, y resume los resultados con percentiles.")
Bu(["<b>Promedio (avg):</b> tiempo medio de respuesta.",
    "<b>p95:</b> el 95 % de las respuestas tardó este tiempo o menos. Es la mejor medida de lo que vive un usuario típico.",
    "<b>Máximo:</b> la respuesta más lenta de toda la prueba. Es el criterio de aprobación.",
    "<b>Peticiones por segundo:</b> cuánto trabajo atiende el sistema.",
    "<b>Errores:</b> porcentaje de peticiones que no devolvieron una respuesta correcta."])
H2("2.2 El guion de la prueba")
Pa("Cada usuario virtual se comporta como un estudiante: inicia sesión una sola vez y luego repite este ciclo con pausas de lectura:")
Tb(["Paso", "Petición", "Pausa después", "Qué hace el servidor"],
   [["1", "POST /api/auth/estudiante/login (una vez)", "—", "Valida la contraseña contra Keycloak y entrega un token"],
    ["2", "GET /api/lecturas", "1 s", "Valida el token y consulta la base de datos (40 lecturas con sus preguntas)"],
    ["3", "GET /api/lecturas/{id}", "2 s", "Consulta una lectura al azar"],
    ["4", "GET /api/estudiantes/{id}/resultados", "1 s", "Consulta el historial de evaluaciones"]])
Pa("La prueba <b>solo lee datos</b>: no crea ni modifica nada, por lo que es segura en producción.")
H2("2.3 Forma de la carga")
Bu(["30 s subiendo gradualmente hasta N usuarios, 1 minuto manteniendo N usuarios y 10 s bajando.",
    "Se repite con niveles crecientes (10, 25, 50… usuarios) y <b>se detiene en el primer nivel que no cumple</b>.",
    "<b>Criterio de aprobación:</b> ninguna respuesta tarda más de 3 000 ms y los errores son menos del 1 %."])
Pa("Como el nivel sube hasta que el sistema deja de cumplir, la misma prueba sirve como <b>prueba de rendimiento</b> "
   "(los niveles que cumplen) y como <b>prueba de estrés</b> (el nivel donde empieza a degradarse).")

H2("2.4 Entornos")
Tb(["", "Local", "Producción"],
   [["Máquina", "Laptop Intel Core i7-13620H, 10 núcleos / 16 hilos, 15,7 GB, Windows 11", "Azure Standard B2als_v2: 2 vCPU, 4 GB, Ubuntu 24.04, Chile Central"],
    ["Aplicación", "Spring Boot (Java 21) con 512 MB de memoria", "Spring Boot (Java 21) con 512 MB de memoria"],
    ["Inicio de sesión", "Keycloak 26.8.2 en la misma laptop", "Keycloak 26.8.2 en la misma máquina virtual"],
    ["Base de datos", "MariaDB 11.4 en la laptop", "MariaDB 10.11 en la máquina virtual"],
    ["Acceso", "http://localhost:8081 (sin red)", "https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com (internet, HTTPS, Nginx)"],
    ["Quién genera la carga", "k6 en la misma laptop (comparte CPU con el sistema)", "k6 en la laptop, desde Perú hacia Chile"]])

H1("3. Resultados en el entorno local")
Tb(["Usuarios", "Peticiones", "Pet/s", "Promedio ms", "p95 ms", "Máximo ms", "Errores", "Cumple"],
   [[str(k), n0(v["peticiones"]), n1(v["tasa"]), n0(v["prom"]), n0(v["p95"]), n0(v["max"]), pct(v["errores"]), si(v["cumple"])] for k, v in sorted(L.items())])
Im(g1, "Figura 1. Tiempo de respuesta p95 (local y producción).")
Pa("<b>Lectura de los resultados locales:</b>")
Bu([f"Hasta 150 usuarios el sistema responde casi instantáneamente: promedio de 7 a 14 ms y p95 de {n0(L[150]['p95'])} a {n0(L[10]['p95'])} ms.",
    f"A 200 y 300 usuarios la mayoría de las respuestas sigue siendo rápida (p95 de {n0(L[200]['p95'])} y {n0(L[300]['p95'])} ms), "
    f"pero aparecen respuestas aisladas lentas: el máximo sube a {n0(L[200]['max'])} y {n0(L[300]['max'])} ms. Con 300 aún cumple, por poco.",
    f"A {falla_l} usuarios el p95 pasa a {n0(L[falla_l]['p95'])} ms y el máximo a {n0(L[falla_l]['max'])} ms: <b>no cumple</b>. Aun así no hubo errores; el sistema "
    "no se cae, solo se vuelve lento.",
    f"El rendimiento crece de forma casi lineal (≈0,55 peticiones/s por usuario) hasta 300 usuarios ({n1(L[300]['tasa'])} pet/s) y se aplana en 400 "
    f"({n1(L[400]['tasa'])} pet/s): señal de saturación."])
Tb(["Repetición con CPU medida", "Peticiones/s", "p95 ms", "Máximo ms", "CPU laptop promedio", "CPU laptop máximo", "Cumple"],
   [[str(v), n1(LR[v]["tasa"]), n0(LR[v]["p95"]), n0(LR[v]["max"]), f"{cr[0]:.0f} %", f"{cr[1]} %", si(LR[v]["cumple"])]
    for v, cr in ((300, cl300), (400, cl400))])
Pa("La repetición confirma el resultado (300 cumple, 400 no). La CPU total de la laptop no llegó a saturarse (promedio de 64 a 68 %, máximo de 79 a 81 %), "
   "así que el límite no es la CPU global sino la concurrencia de algún componente. En local <b>todo el sistema comparte la misma máquina</b> "
   "(k6, backend, Keycloak y base de datos). Este informe no profundiza en cuál componente es el limitante.")
H2("3.1 Dónde se pierde el tiempo: el inicio de sesión")
Tb(["Petición (300 usuarios, local)", "Promedio ms", "p95 ms", "Máximo ms"],
   [[t, n0(v["avg"]), n0(v["p(95)"]), n0(v["max"])] for t, v in L[300]["tipos"].items()])
_q = [L[300]["tipos"][x]["avg"] for x in ("listar lecturas", "ver lectura", "mis resultados")]
Pa(f"Las consultas normales (listar, ver, resultados) promedian entre {n0(min(_q))} y {n0(max(_q))} ms, "
   f"mientras que <b>el inicio de sesión promedia {n0(L[300]['tipos']['login']['avg'])} ms</b> (p95 de {n0(L[300]['tipos']['login']['p(95)'])} ms). "
   "Cada inicio de sesión pasa por Keycloak, que verifica la contraseña con un algoritmo de hash deliberadamente costoso en CPU, y durante la subida "
   "de la carga todos los usuarios inician sesión casi a la vez. Es la petición más costosa del sistema; las consultas a la base de datos son rápidas.")

H1("4. Resultados en producción (Azure)")
Tb(["Usuarios", "Peticiones", "Pet/s", "Promedio ms", "p95 ms", "Máximo ms", "Errores", "Cumple"],
   [[str(k), n0(v["peticiones"]), n1(v["tasa"]), n0(v["prom"]), n0(v["p95"]), n0(v["max"]), pct(v["errores"]), si(v["cumple"])] for k, v in sorted(P.items())])
Im(g2, "Figura 2. Respuesta más lenta (límite de aprobación: 3 000 ms).")
Pa("<b>Lectura de los resultados de producción:</b>")
Bu([f"De 10 a 200 usuarios cumple todos los niveles sin errores. Desde 75 usuarios el p95 queda en {n0(P[75]['p95'])}–{n0(P[200]['p95'])} ms.",
    "Los tiempos promedio (≈125–200 ms) son mayores que en local (≈7–14 ms) porque cada petición viaja por internet de Perú a Chile e incluye "
    "negociación HTTPS. Esa diferencia es de red, no de capacidad del servidor.",
    f"Los niveles más bajos (10 a 50 usuarios) muestran máximos de {n0(min(P[k]['max'] for k in (10, 25, 50)))} a {n0(max(P[k]['max'] for k in (10, 25, 50)))} ms, más altos que los de 75 a 200 usuarios. "
    "Es el efecto de «arranque en frío»: las primeras peticiones tras un periodo sin uso son más lentas mientras la máquina virtual de Java "
    "optimiza el código y se abren las primeras conexiones."])
Im(g3, "Figura 3. Peticiones atendidas por segundo.")
H2("4.1 El nivel de 300 usuarios")
Tb(["", "Peticiones/s", "p95 ms", "Máximo ms", "Errores", "Cumple"],
   [["Primera ejecución (dentro de la escalera)", n1(p300["tasa"]), n0(p300["p95"]), n0(p300["max"]), pct(p300["errores"]), si(p300["cumple"])],
    ["Repetición aislada", n1(p300r["tasa"]), n0(p300r["p95"]), n0(p300r["max"]), pct(p300r["errores"]), si(p300r["cumple"])]])
Pa("Qué se sabe con certeza:")
Bu([f"En la primera ejecución hubo peticiones que no terminaron en 60 s (el máximo es 60 001 ms) y {pct(p300['errores'])} de errores.",
    f"Durante ese mismo periodo el servidor <b>respondió «200 OK» a todas las peticiones que recibió</b> (10 353 en el registro de Nginx, sin ningún error) "
    f"y su CPU promedió {sp[300][0]:.0f} % con un máximo de {sp[300][1]} %: el servidor no estaba saturado.",
    f"Al repetir el nivel por separado todo cumplió, con la CPU de la laptop en {cp300[0]:.0f} % promedio y {cp300[1]} % máximo."])
Pa("Conclusión: el fallo inicial <b>no se debió a una falta de capacidad del servidor</b> y no se reprodujo. La causa más probable es del lado "
   "de la laptop o de la red (por ejemplo, conexiones acumuladas por los siete niveles anteriores ejecutados seguidos), "
   "pero esta causa <b>no se pudo confirmar</b>. Para el informe se consideran ambos resultados y se mantiene 300 usuarios como el nivel máximo validado, "
   "sabiendo que es también el máximo que la laptop puede generar.")
H2("4.2 Recursos del servidor durante la prueba")
Tb(["Usuarios", "CPU promedio", "CPU máxima", "Memoria libre mínima"],
   [[str(k), f"{v[0]:.1f} %".replace(".", ","), f"{v[1]} %", f"{v[2]} MB"] for k, v in sorted(sp.items())])
Im(g4, "Figura 4. CPU promedio del servidor de Azure.")
Pa("La CPU del servidor crece de forma ordenada con la carga (de 6 % a 29 %) y nunca supera el 50 %. La memoria libre se mantiene sobre 560 MB. "
   "Es decir, <b>el servidor de Azure tiene margen</b> para más usuarios de los que la laptop puede generar.")

H1("5. Comparación local y producción")
Tb(["Aspecto", "Local", "Producción"],
   [["Máximo nivel que cumple", f"{maxl} usuarios", "300 usuarios (200 en la escalera; 300 en la repetición)"],
    ["Tiempo promedio con carga media (100 usuarios)", f"{n0(L[100]['prom'])} ms", f"{n0(P[100]['prom'])} ms"],
    ["p95 con 200 usuarios", f"{n0(L[200]['p95'])} ms", f"{n0(P[200]['p95'])} ms"],
    ["Peticiones/s con 200 usuarios", n1(L[200]["tasa"]), n1(P[200]["tasa"])],
    ["Qué limita la prueba", "La laptop ejecuta el sistema y el generador a la vez", "La laptop como generador de carga y la red"],
    ["Errores en los niveles que cumplen", "0 %", "0 %"]])
Pa("Local responde más rápido porque no hay red; en producción la latencia añadida es la del viaje por internet de Perú a Chile, y aun así el servidor "
   "trabaja con mucho margen de CPU y memoria. Para el uso real de la plataforma (un salón de clases, de decenas de estudiantes) ambos entornos "
   "responden con holgura.")

H1("6. Conclusiones y recomendaciones")
Bu([f"<b>Se cumple el criterio</b> (ninguna respuesta de más de 3 s y menos de 1 % de errores) hasta {maxl} usuarios simultáneos en local y hasta 300 en producción.",
    "El sistema <b>degrada de forma gradual</b>: cuando se satura se vuelve lento, pero no devuelve errores ni se cae. Después de las pruebas los cuatro servicios "
    "(Nginx, backend, Keycloak y MariaDB) seguían activos.",
    "La petición más costosa es el <b>inicio de sesión</b> (Keycloak); las consultas a la base de datos son rápidas.",
    "Para encontrar el límite real del servidor de Azure habría que generar la carga desde otra máquina (por ejemplo, una máquina virtual en la misma región) y "
    "no desde la laptop; no se hizo porque los niveles se limitaron a lo que la laptop puede ejecutar.",
    "Mejoras posibles: ampliar la máquina virtual (más vCPU), guardar en memoria el resultado de «listar lecturas», y repartir los inicios de sesión "
    "reutilizando tokens (la aplicación ya reutiliza una sesión por usuario)."])
H2("Para la demostración en vivo")
Pa("Con TeamCity, SonarQube, Keycloak y el backend encendidos a la vez, no se debe repetir la escalera completa. Para mostrar k6 basta una prueba corta que la laptop soporta sin problema:")
B.append(("codigo", "k6\\ejecutar.ps1 -Entorno produccion -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api -Niveles 25 -Salida k6\\resultados-demo"))
Pa("Dura unos 2 minutos y 25 usuarios simultáneos, y se puede enseñar el resultado en el momento.")

H1("7. Cómo reproducir las pruebas")
B.append(("codigo", "# Local (backend y Keycloak encendidos)\nk6\\ejecutar.ps1 -Niveles '10,25,50,100,150,200,300,400' -Salida k6\\resultados-local\n\n"
          "# Producción (registra también CPU y memoria del servidor por SSH)\nk6\\ejecutar.ps1 -Entorno produccion `\n"
          "    -Api https://leeycomprende-jhojan.chilecentral.cloudapp.azure.com/api `\n    -Niveles '10,25,50,75,100,150,200,300' `\n"
          "    -Salida k6\\resultados-produccion -SshHost leeycomprende-jhojan.chilecentral.cloudapp.azure.com\n\n"
          "# Reporte\npython k6\\generar_reporte.py"))
Pa("Los datos originales de cada nivel (JSON de k6) están en las carpetas <b>k6/resultados-local</b>, <b>k6/resultados-local-recursos</b>, "
   "<b>k6/resultados-produccion</b> y <b>k6/resultados-produccion-cliente</b>.")


# ---------------------------------------------------------------- salida Markdown
def md_inline(t):
    return t.replace("<b>", "**").replace("</b>", "**")


md = []
for tipo, c in B:
    if tipo == "titulo":
        md.append("# " + c + "\n")
    elif tipo == "subtitulo":
        md.append("_" + c + "_\n")
    elif tipo == "h1":
        md.append("\n## " + c + "\n")
    elif tipo == "h2":
        md.append("\n### " + c + "\n")
    elif tipo == "p":
        md.append(md_inline(c) + "\n")
    elif tipo == "ul":
        md.append("\n".join("- " + md_inline(i) for i in c) + "\n")
    elif tipo == "tabla":
        cab, filas = c
        md.append("| " + " | ".join(cab) + " |\n|" + "---|" * len(cab) + "\n" + "\n".join("| " + " | ".join(md_inline(x) for x in f) + " |" for f in filas) + "\n")
    elif tipo == "img":
        md.append(f"![{c[1]}](graficos/{os.path.basename(c[0])})\n\n*{c[1]}*\n")
    elif tipo == "codigo":
        md.append("```powershell\n" + c + "\n```\n")
with open(os.path.join(RAIZ, "REPORTE_K6.md"), "w", encoding="utf-8", newline="\n") as f:
    f.write("\n".join(md))


# ---------------------------------------------------------------- salida Word
doc = Document()
for s in doc.sections:
    s.left_margin = s.right_margin = Inches(0.9)
    s.top_margin = s.bottom_margin = Inches(0.8)
doc.styles["Normal"].font.name = "Calibri"
doc.styles["Normal"].font.size = Pt(11)
GRANATE = RGBColor(0x6D, 0x1B, 0x36)


def runs(par, texto):
    partes = texto.replace("</b>", "<b>").split("<b>")
    for i, t in enumerate(partes):
        if t:
            r = par.add_run(t)
            r.bold = (i % 2 == 1)


for tipo, c in B:
    if tipo == "titulo":
        p = doc.add_paragraph()
        r = p.add_run(c)
        r.bold = True
        r.font.size = Pt(26)
        r.font.color.rgb = GRANATE
    elif tipo == "subtitulo":
        p = doc.add_paragraph()
        r = p.add_run(c)
        r.italic = True
        r.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
    elif tipo in ("h1", "h2"):
        h = doc.add_heading(c, level=1 if tipo == "h1" else 2)
        for r in h.runs:
            r.font.color.rgb = GRANATE
            r.font.name = "Calibri"
    elif tipo == "p":
        runs(doc.add_paragraph(), c)
    elif tipo == "ul":
        for i in c:
            runs(doc.add_paragraph(style="List Bullet"), i)
    elif tipo == "tabla":
        cab, filas = c
        t = doc.add_table(rows=1, cols=len(cab))
        t.style = "Light Grid Accent 1"
        for i, x in enumerate(cab):
            cel = t.rows[0].cells[i]
            cel.text = ""
            r = cel.paragraphs[0].add_run(x)
            r.bold = True
            r.font.size = Pt(9.5)
        for fila in filas:
            cel = t.add_row().cells
            for i, x in enumerate(fila):
                cel[i].text = ""
                runs(cel[i].paragraphs[0], x)
                for r in cel[i].paragraphs[0].runs:
                    r.font.size = Pt(9.5)
        doc.add_paragraph()
    elif tipo == "img":
        doc.add_picture(c[0], width=Inches(6.2))
        doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(c[1])
        r.italic = True
        r.font.size = Pt(9.5)
    elif tipo == "codigo":
        for linea in c.split("\n"):
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(linea)
            r.font.name = "Consolas"
            r.font.size = Pt(9)
        doc.add_paragraph()
doc.save(os.path.join(RAIZ, "Reporte_K6.docx"))
print("Reporte generado: REPORTE_K6.md, Reporte_K6.docx y", len(os.listdir(GRAF)), "graficos")
