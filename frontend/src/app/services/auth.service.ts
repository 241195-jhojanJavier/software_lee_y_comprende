import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiauthdocentelogin, apiauthestudiantelogin } from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { CredencialesDocente, LoginEstudiante, Sesion } from './models/dominio.model';

/** Consume los endpoints de autenticación con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  loginDocente(credenciales: CredencialesDocente): Observable<Sesion> {
    return this.api.invocar(apiauthdocentelogin, { body: credenciales }, () =>
      this.mock.loginDocente(credenciales),
    );
  }

  loginEstudiante(login: LoginEstudiante): Observable<Sesion> {
    return this.api.invocar(apiauthestudiantelogin, { body: login }, () =>
      this.mock.loginEstudiante(login),
    );
  }
}
