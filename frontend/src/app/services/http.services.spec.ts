import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { ConexionService } from './core/conexion.service';
import { EstudianteService } from './estudiante.service';
import { EvaluacionService } from './evaluacion.service';
import { LecturaService } from './lectura.service';
import { LecturaGuardar } from './models/dominio.model';
import { ReporteService } from './reporte.service';

const API = 'http://localhost:8081/api';
const LECTURA: LecturaGuardar = {
  titulo: 'T',
  area: 'Comunicación',
  dificultad: 'BASICA',
  grado: 1,
  texto: 'texto',
  preguntas: [],
};

describe('Servicios HTTP', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function esperarPeticion<T>(obs: Observable<T>, metodo: string, url: string, cuerpo: object | null): Promise<T> {
    const promesa = firstValueFrom(obs);
    const req = http.expectOne(`${API}${url}`);
    expect(req.request.method).toBe(metodo);
    req.flush(cuerpo);
    return promesa;
  }

  it('consume los endpoints REST esperados', async () => {
    const auth = TestBed.inject(AuthService);
    const estudiantes = TestBed.inject(EstudianteService);
    const lecturas = TestBed.inject(LecturaService);
    const evaluaciones = TestBed.inject(EvaluacionService);
    const reportes = TestBed.inject(ReporteService);
    const cred = { usuario: 'u', contrasena: 'c' };

    await esperarPeticion(auth.loginDocente(cred), 'POST', '/auth/docente/login', {});
    await esperarPeticion(auth.loginEstudiante({ estudianteId: 1, contrasena: 'c' }), 'POST', '/auth/estudiante/login', {});
    await esperarPeticion(estudiantes.listarPorGrado(2), 'GET', '/estudiantes?grado=2', []);
    await esperarPeticion(estudiantes.obtener(1), 'GET', '/estudiantes/1', {});
    await esperarPeticion(estudiantes.registrar({ nombres: 'A', grado: 1, contrasena: 'c' }), 'POST', '/estudiantes', {});
    await esperarPeticion(lecturas.listar(), 'GET', '/lecturas', []);
    await esperarPeticion(lecturas.obtener(3), 'GET', '/lecturas/3', {});
    await esperarPeticion(lecturas.crear(LECTURA), 'POST', '/lecturas', {});
    await esperarPeticion(lecturas.actualizar(3, LECTURA), 'PUT', '/lecturas/3', {});
    await esperarPeticion(lecturas.eliminar(3), 'DELETE', '/lecturas/3', null);
    await esperarPeticion(
      evaluaciones.enviar({ lecturaId: 1, estudianteId: 1, respuestas: [] }),
      'POST',
      '/evaluaciones',
      {},
    );
    await esperarPeticion(evaluaciones.obtenerResultado(5), 'GET', '/evaluaciones/5', {});
    await esperarPeticion(evaluaciones.historial(1), 'GET', '/estudiantes/1/resultados', []);
    await esperarPeticion(evaluaciones.criticasPendientes(), 'GET', '/evaluaciones/criticas/pendientes', []);
    await esperarPeticion(
      evaluaciones.revisarCritica(2, { puntaje: 1, comentario: '' }),
      'PUT',
      '/evaluaciones/criticas/2',
      null,
    );
    await esperarPeticion(reportes.seguimiento(), 'GET', '/reportes/seguimiento', []);
  });

  it('responde con datos simulados cuando no hay backend', async () => {
    TestBed.inject(ConexionService).activarModoSimulado();
    const auth = TestBed.inject(AuthService);
    const estudiantes = TestBed.inject(EstudianteService);
    const lecturas = TestBed.inject(LecturaService);
    const evaluaciones = TestBed.inject(EvaluacionService);
    const reportes = TestBed.inject(ReporteService);

    expect((await firstValueFrom(auth.loginDocente({ usuario: 'docente', contrasena: 'docente123' }))).rol).toBe('DOCENTE');
    expect((await firstValueFrom(auth.loginEstudiante({ estudianteId: 1, contrasena: '123456' }))).rol).toBe('ESTUDIANTE');
    expect((await firstValueFrom(estudiantes.listarPorGrado(1))).length).toBeGreaterThan(0);
    expect((await firstValueFrom(estudiantes.obtener(1))).id).toBe(1);
    const nuevo = await firstValueFrom(estudiantes.registrar({ nombres: 'Nuevo', grado: 1, contrasena: 'clave123' }));
    const creada = await firstValueFrom(lecturas.crear(LECTURA));
    expect((await firstValueFrom(lecturas.obtener(creada.id))).titulo).toBe('T');
    await firstValueFrom(lecturas.actualizar(creada.id, { ...LECTURA, titulo: 'U' }));
    await firstValueFrom(lecturas.eliminar(creada.id));
    expect((await firstValueFrom(lecturas.listar())).some((l) => l.id === creada.id)).toBe(false);
    const resultado = await firstValueFrom(
      evaluaciones.enviar({ lecturaId: 1, estudianteId: nuevo.id, respuestas: [] }),
    );
    expect((await firstValueFrom(evaluaciones.obtenerResultado(resultado.id))).id).toBe(resultado.id);
    expect(await firstValueFrom(evaluaciones.historial(nuevo.id))).toHaveLength(1);
    const pendientes = await firstValueFrom(evaluaciones.criticasPendientes());
    await firstValueFrom(evaluaciones.revisarCritica(pendientes[0].id, { puntaje: 0, comentario: '' }));
    expect((await firstValueFrom(reportes.seguimiento())).length).toBeGreaterThan(0);
    const reporte = await firstValueFrom(reportes.resumen({ grado: 1 }));
    expect(reporte.grado).toBe(1);
    expect(reporte.totalEvaluaciones).toBeGreaterThanOrEqual(0);
    const filtradas = await firstValueFrom(lecturas.listar({ grado: 1, dificultad: 'BASICA' }));
    expect(filtradas.every((l) => l.grado === 1 && l.dificultad === 'BASICA')).toBe(true);
  });

  it('envía los filtros como query params (predicados Criteria en el backend)', async () => {
    const lecturas = TestBed.inject(LecturaService);
    const reportes = TestBed.inject(ReporteService);

    await esperarPeticion(
      lecturas.listar({ grado: 2, area: ' Cuentos ', dificultad: 'BASICA' }),
      'GET',
      '/lecturas?grado=2&area=Cuentos&dificultad=BASICA',
      [],
    );
    await esperarPeticion(reportes.resumen(), 'GET', '/reportes', {});
    await esperarPeticion(
      reportes.resumen({ grado: 3, lecturaId: 1, estudianteId: 4 }),
      'GET',
      '/reportes?grado=3&lecturaId=1&estudianteId=4',
      {},
    );
  });
});
