import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ApiClient } from './api-client.service';
import { ConexionService } from './conexion.service';

const URL = 'http://localhost:8081/api';

describe('ApiClient', () => {
  let api: ApiClient;
  let http: HttpTestingController;
  let conexion: ConexionService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(ApiClient);
    http = TestBed.inject(HttpTestingController);
    conexion = TestBed.inject(ConexionService);
  });

  afterEach(() => http.verify());

  it('realiza GET contra el backend', async () => {
    const respuesta = firstValueFrom(api.get<number[]>('/datos', () => []));
    http.expectOne(`${URL}/datos`).flush([1, 2]);
    expect(await respuesta).toEqual([1, 2]);
  });

  it('usa la simulación si el backend no responde (status 0)', async () => {
    const respuesta = firstValueFrom(api.post<string>('/x', {}, () => 'simulado'));
    http.expectOne(`${URL}/x`).error(new ProgressEvent('error'), { status: 0 });
    expect(await respuesta).toBe('simulado');
    expect(conexion.modoSimulado()).toBe(true);
  });

  it('propaga errores HTTP distintos de conexión', async () => {
    const respuesta = firstValueFrom(api.put<string>('/x', {}, () => 'simulado'));
    http.expectOne(`${URL}/x`).flush({}, { status: 500, statusText: 'Error' });
    await expect(respuesta).rejects.toBeInstanceOf(HttpErrorResponse);
  });

  it('en modo simulado no llama al backend', async () => {
    conexion.activarModoSimulado();
    expect(await firstValueFrom(api.delete<string>('/x', () => 'local'))).toBe('local');
    http.expectNone(`${URL}/x`);
  });

  it('convierte en error las excepciones de la simulación', async () => {
    conexion.activarModoSimulado();
    const fallo = firstValueFrom(
      api.get<string>('/x', () => {
        throw new Error('no existe');
      }),
    );
    await expect(fallo).rejects.toThrow('no existe');
  });
});
