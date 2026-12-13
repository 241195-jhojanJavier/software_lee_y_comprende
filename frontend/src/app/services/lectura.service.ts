import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  apilecturadelete,
  apilecturagetall,
  apilecturagetbyid,
  apilecturainsert,
  apilecturaupdate,
} from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { Dificultad, Grado, Lectura, LecturaGuardar } from './models/dominio.model';

/** Filtros opcionales: el backend los convierte en predicados de Criteria JPA. */
export interface FiltroLecturas {
  grado?: Grado;
  area?: string;
  dificultad?: Dificultad;
}

/** Consume los endpoints de lecturas con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class LecturaService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  listar(filtro: FiltroLecturas = {}): Observable<Lectura[]> {
    const parametros = {
      grado: filtro.grado?.toString(),
      area: filtro.area?.trim() || undefined,
      dificultad: filtro.dificultad,
    };
    return this.api.invocar(apilecturagetall, parametros, () =>
      this.mock
        .listarLecturas()
        .filter(
          (l) =>
            (!filtro.grado || l.grado === filtro.grado) &&
            (!filtro.dificultad || l.dificultad === filtro.dificultad) &&
            (!parametros.area || l.area.toLowerCase().includes(parametros.area.toLowerCase())),
        ),
    );
  }

  obtener(id: number): Observable<Lectura> {
    return this.api.invocar(apilecturagetbyid, { id: String(id) }, () => this.mock.obtenerLectura(id));
  }

  crear(lectura: LecturaGuardar): Observable<Lectura> {
    return this.api.invocar(apilecturainsert, { body: lectura }, () => this.mock.crearLectura(lectura));
  }

  actualizar(id: number, lectura: LecturaGuardar): Observable<Lectura> {
    return this.api.invocar(apilecturaupdate, { id: String(id), body: lectura }, () =>
      this.mock.actualizarLectura(id, lectura),
    );
  }

  eliminar(id: number): Observable<void> {
    return this.api.invocar(apilecturadelete, { id: String(id) }, () => this.mock.eliminarLectura(id));
  }
}
