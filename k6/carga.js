// Prueba de concurrencia: cuántos usuarios simultáneos reciben TODAS sus respuestas en 3 s o menos.
import http from 'k6/http';
import { check, sleep } from 'k6';

const API = __ENV.API || 'http://localhost:8081/api';
const VUS = Number(__ENV.VUS || 10);
const DURACION = __ENV.DURACION || '1m';
const SALIDA = __ENV.SALIDA || 'k6/resultados';
const CLAVE = __ENV.CLAVE || '123456'; // cuentas de prueba locales

export const options = {
  stages: [
    { duration: '30s', target: VUS },
    { duration: DURACION, target: VUS },
    { duration: '10s', target: 0 },
  ],
  // Solo se mide la carga; la preparación (setup) no cuenta.
  thresholds: {
    // Requisito: ninguna respuesta debe tardar mas de 3 segundos.
    'http_req_duration{scenario:default}': ['max<=3000'],
    'http_req_failed{scenario:default}': ['rate<0.01'],
    'http_reqs{scenario:default}': ['count>0'],
    // Submetricas por tipo de peticion (solo para el reporte).
    'http_req_duration{name:login}': ['max>=0'],
    'http_req_duration{name:listar lecturas}': ['max>=0'],
    'http_req_duration{name:ver lectura}': ['max>=0'],
    'http_req_duration{name:mis resultados}': ['max>=0'],
  },
  setupTimeout: '3m',
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

const json = { 'Content-Type': 'application/json' };

export function setup() {
  const estudiantes = [];
  for (let grado = 1; grado <= 5; grado++) {
    const r = http.get(`${API}/estudiantes?grado=${grado}`);
    if (r.status === 200) estudiantes.push(...r.json().map((e) => e.id));
  }
  // Descarta las cuentas de prueba que no pueden iniciar sesión y las informa.
  const validos = estudiantes.filter((id) => {
    const r = http.post(`${API}/auth/estudiante/login`,
      JSON.stringify({ estudianteId: id, contrasena: CLAVE }),
      { headers: json, responseCallback: http.expectedStatuses({ min: 200, max: 599 }) });
    if (r.status !== 200) console.warn(`Estudiante id=${id} no puede iniciar sesion (HTTP ${r.status}): ${r.body}`);
    return r.status === 200;
  });
  if (validos.length === 0) throw new Error('Ningun estudiante puede iniciar sesion: revisa Keycloak y la BD.');
  return { estudiantes: validos };
}

let sesion = null; // una sesión por usuario virtual

export default function (datos) {
  if (!sesion) {
    const id = datos.estudiantes[(__VU - 1) % datos.estudiantes.length];
    const r = http.post(`${API}/auth/estudiante/login`,
      JSON.stringify({ estudianteId: id, contrasena: CLAVE }),
      { headers: json, tags: { name: 'login' } });
    if (!check(r, { 'login 200': (x) => x.status === 200 })) {
      sleep(1);
      return;
    }
    sesion = { id, headers: { ...json, Authorization: `Bearer ${r.json('token')}` } };
  }

  const lista = http.get(`${API}/lecturas`, { headers: sesion.headers, tags: { name: 'listar lecturas' } });
  check(lista, { 'lecturas 200': (x) => x.status === 200 });
  sleep(1);

  if (lista.status === 200 && lista.json().length > 0) {
    const lecturas = lista.json();
    const elegida = lecturas[Math.floor(Math.random() * lecturas.length)];
    const detalle = http.get(`${API}/lecturas/${elegida.id}`,
      { headers: sesion.headers, tags: { name: 'ver lectura' } });
    check(detalle, { 'lectura 200': (x) => x.status === 200 });
    sleep(2);
  }

  const historial = http.get(`${API}/estudiantes/${sesion.id}/resultados`,
    { headers: sesion.headers, tags: { name: 'mis resultados' } });
  check(historial, { 'resultados 200': (x) => x.status === 200 });
  sleep(1);
}

export function handleSummary(data) {
  const t = data.metrics['http_req_duration{scenario:default}'].values;
  const fallos = data.metrics['http_req_failed{scenario:default}'].values.rate * 100;
  const peticiones = data.metrics['http_reqs{scenario:default}'].values;
  const cumple = t.max <= 3000 && fallos < 1;
  const mx = (n) => { const m = data.metrics[`http_req_duration{name:${n}}`]; return m ? m.values.max.toFixed(0) : '-'; };
  const fila = `| ${VUS} | ${peticiones.count} | ${peticiones.rate.toFixed(1)} | ${t.avg.toFixed(0)} | `
    + `${t['p(95)'].toFixed(0)} | ${t.max.toFixed(0)} | ${mx('login')} | ${mx('listar lecturas')} | ${mx('ver lectura')} | ${mx('mis resultados')} | `
    + `${fallos.toFixed(2)} % | ${cumple ? 'Sí' : 'No'} |\n`;
  return {
    stdout: `\nUsuarios | Peticiones | Pet/s | Prom | p95 | Máx | Máx login | Máx listar | Máx ver | Máx resultados | Errores | Cumple\n${fila}`,
    [`${SALIDA}/nivel-${String(VUS).padStart(4, '0')}.md`]: fila,
    [`${SALIDA}/nivel-${String(VUS).padStart(4, '0')}.json`]: JSON.stringify(data, null, 2),
  };
}
