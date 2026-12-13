import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom, throwError } from 'rxjs';
import { ConexionService } from '../services/core/conexion.service';
import { LoadingService } from '../services/core/loading.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { SesionService } from '../services/core/sesion.service';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor, mensajeHttp } from './error.interceptor';
import { loadingInterceptor } from './loading.interceptor';

const API = 'http://localhost:8081/api';

describe('Interceptores HTTP', () => {
  let http: HttpClient;
  let controlador: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, loadingInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controlador = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controlador.verify());

  describe('authInterceptor', () => {
    it('agrega el token Bearer a las peticiones de la API', () => {
      TestBed.inject(SesionService).iniciar({ token: 'abc', rol: 'DOCENTE', nombre: 'D', usuarioId: 1 });
      http.get(`${API}/x`).subscribe();
      http.get('https://externo.com/x').subscribe();
      expect(controlador.expectOne(`${API}/x`).request.headers.get('Authorization')).toBe('Bearer abc');
      expect(controlador.expectOne('https://externo.com/x').request.headers.has('Authorization')).toBe(false);
    });

    it('no agrega cabecera sin sesión', () => {
      http.get(`${API}/x`).subscribe();
      expect(controlador.expectOne(`${API}/x`).request.headers.has('Authorization')).toBe(false);
    });
  });

  describe('loadingInterceptor', () => {
    it('activa el spinner mientras la petición está en curso', () => {
      const loading = TestBed.inject(LoadingService);
      http.get(`${API}/x`).subscribe();
      expect(loading.cargando()).toBe(true);
      controlador.expectOne(`${API}/x`).flush({});
      expect(loading.cargando()).toBe(false);
    });
  });

  describe('errorInterceptor', () => {
    async function fallar(status: number, cuerpo: object | null = null): Promise<void> {
      const promesa = firstValueFrom(http.get(`${API}/x`));
      if (status === 0) {
        controlador.expectOne(`${API}/x`).error(new ProgressEvent('error'), { status: 0 });
      } else {
        controlador.expectOne(`${API}/x`).flush(cuerpo, { status, statusText: 'Error' });
      }
      await expect(promesa).rejects.toBeInstanceOf(HttpErrorResponse);
    }

    it('activa el modo simulado si no hay conexión', async () => {
      await fallar(0);
      expect(TestBed.inject(ConexionService).modoSimulado()).toBe(true);
    });

    it('cierra la sesión y redirige al login ante un 401', async () => {
      const sesion = TestBed.inject(SesionService);
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      sesion.iniciar({ token: 'x', rol: 'DOCENTE', nombre: 'D', usuarioId: 1 });
      await fallar(401);
      expect(sesion.sesion()).toBeNull();
      expect(navegar).toHaveBeenCalledWith(['/login']);
    });

    it('notifica los demás errores', async () => {
      await fallar(403);
      expect(TestBed.inject(NotificacionService).notificaciones()[0].mensaje).toContain('permisos');
    });

    it('deja pasar errores que no son HTTP', async () => {
      const resultado = TestBed.runInInjectionContext(() =>
        errorInterceptor(
          {} as never,
          () => throwError(() => new Error('otro')),
        ),
      );
      await expect(firstValueFrom(resultado)).rejects.toThrow('otro');
    });
  });

  describe('mensajeHttp', () => {
    const error = (status: number, cuerpo: unknown = null) =>
      new HttpErrorResponse({ status, error: cuerpo });

    it('prioriza el mensaje enviado por el backend', () => {
      expect(mensajeHttp(error(400, { message: 'Dato inválido' }))).toBe('Dato inválido');
    });

    it('traduce estados conocidos y errores de servidor', () => {
      expect(mensajeHttp(error(404))).toContain('no existe');
      expect(mensajeHttp(error(503))).toContain('servidor');
      expect(mensajeHttp(error(418))).toBe('Ocurrió un error inesperado.');
    });
  });
});
