import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, map, of, throwError } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { StrictHttpResponse } from '../../api/strict-http-response';
import { API_BASE_URL } from './api.config';
import { ConexionService } from './conexion.service';

export type Simulacion<T> = () => T;

/** Firma de las funciones generadas por ng-openapi-gen en app/api/fn/operations. */
export type OperacionApi<P> = (
  http: HttpClient,
  rootUrl: string,
  params: P,
  context?: HttpContext,
) => Observable<StrictHttpResponse<unknown>>;

/**
 * Cliente HTTP base. Si el backend no responde (status 0) cambia a modo
 * simulado y resuelve la petición con los datos en memoria.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly conexion = inject(ConexionService);
  private readonly configuracion = inject(ApiConfiguration);

  get<T>(ruta: string, simulacion: Simulacion<T>): Observable<T> {
    return this.ejecutar(() => this.http.get<T>(this.url(ruta)), simulacion);
  }

  post<T>(ruta: string, cuerpo: unknown, simulacion: Simulacion<T>): Observable<T> {
    return this.ejecutar(() => this.http.post<T>(this.url(ruta), cuerpo), simulacion);
  }

  put<T>(ruta: string, cuerpo: unknown, simulacion: Simulacion<T>): Observable<T> {
    return this.ejecutar(() => this.http.put<T>(this.url(ruta), cuerpo), simulacion);
  }

  delete<T>(ruta: string, simulacion: Simulacion<T>): Observable<T> {
    return this.ejecutar(() => this.http.delete<T>(this.url(ruta)), simulacion);
  }

  /**
   * Ejecuta una operación del cliente generado con OpenAPI (carpeta app/api,
   * generada en posope con ng-openapi-gen) y devuelve solo el cuerpo de la respuesta.
   * El tipo T es el modelo de dominio que usa la aplicación.
   */
  invocar<P, T>(operacion: OperacionApi<P>, parametros: P, simulacion: Simulacion<T>): Observable<T> {
    return this.ejecutar(
      () =>
        operacion(this.http, this.configuracion.rootUrl, parametros).pipe(
          map((respuesta) => respuesta.body as T),
        ),
      simulacion,
    );
  }

  private ejecutar<T>(peticion: () => Observable<T>, simulacion: Simulacion<T>): Observable<T> {
    if (this.conexion.modoSimulado()) {
      return this.simular(simulacion);
    }
    return peticion().pipe(catchError((error: unknown) => this.recuperar(error, simulacion)));
  }

  private recuperar<T>(error: unknown, simulacion: Simulacion<T>): Observable<T> {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      this.conexion.activarModoSimulado();
      return this.simular(simulacion);
    }
    return throwError(() => error);
  }

  private simular<T>(simulacion: Simulacion<T>): Observable<T> {
    return defer(() => of(simulacion()));
  }

  private url(ruta: string): string {
    return `${this.baseUrl}${ruta}`;
  }
}
