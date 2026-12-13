import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apireporteget, apireporteseguimientogetall } from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { FiltroReporte, RegistroSeguimiento, ReporteResumen } from './models/evaluacion.model';

/** Consume los endpoints de reportes con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  seguimiento(): Observable<RegistroSeguimiento[]> {
    return this.api.invocar(apireporteseguimientogetall, undefined, () => this.mock.seguimiento());
  }

  /** GET /api/reportes?grado=&lecturaId=&estudianteId= (consulta con Criteria JPA en el backend). */
  resumen(filtro: FiltroReporte = {}): Observable<ReporteResumen> {
    const parametros = {
      grado: filtro.grado?.toString(),
      lecturaId: filtro.lecturaId?.toString(),
      estudianteId: filtro.estudianteId?.toString(),
    };
    return this.api.invocar(apireporteget, parametros, () => this.mock.reporte(filtro));
  }
}
