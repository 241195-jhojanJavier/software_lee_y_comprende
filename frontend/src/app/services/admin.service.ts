import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  apiadmindocenteinsert,
  apiadminresumenget,
  apiadminusuariogetall,
  apiadminusuarioupdatecontrasena,
  apiadminusuarioupdateestado,
} from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { NuevoDocente, ResumenSistema, UsuarioSistema } from './models/dominio.model';

/** Operaciones exclusivas del superadministrador (cliente generado por OpenAPI). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  resumen(): Observable<ResumenSistema> {
    return this.api.invocar(apiadminresumenget, undefined, () => this.mock.resumenSistema());
  }

  usuarios(): Observable<UsuarioSistema[]> {
    return this.api.invocar(apiadminusuariogetall, undefined, () => this.mock.usuariosSistema());
  }

  crearDocente(nuevo: NuevoDocente): Observable<UsuarioSistema> {
    return this.api.invocar(apiadmindocenteinsert, { body: nuevo }, () => this.mock.sinSoporteDemo());
  }

  cambiarContrasena(id: number, contrasena: string): Observable<void> {
    return this.api.invocar(
      apiadminusuarioupdatecontrasena,
      { id: String(id), body: { contrasena } },
      () => this.mock.cambiarContrasena(id, contrasena),
    );
  }

  cambiarEstado(id: number, activo: boolean): Observable<UsuarioSistema> {
    return this.api.invocar(apiadminusuarioupdateestado, { id: String(id), body: { activo } }, () =>
      this.mock.sinSoporteDemo(),
    );
  }
}
