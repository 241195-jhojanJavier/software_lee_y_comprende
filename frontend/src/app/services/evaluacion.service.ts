import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  apiestudianteresultadogetall,
  apievaluacioncriticapendientegetall,
  apievaluacioncriticaupdate,
  apievaluaciongetbyid,
  apievaluacioninsert,
} from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import {
  EnvioRespuestas,
  RespuestaCriticaPendiente,
  Resultado,
  RevisionCritica,
} from './models/evaluacion.model';

/** Consume los endpoints de evaluaciones con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class EvaluacionService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  enviar(envio: EnvioRespuestas): Observable<Resultado> {
    return this.api.invocar(apievaluacioninsert, { body: envio }, () => this.mock.evaluar(envio));
  }

  obtenerResultado(id: number): Observable<Resultado> {
    return this.api.invocar(apievaluaciongetbyid, { id: String(id) }, () =>
      this.mock.obtenerResultado(id),
    );
  }

  historial(estudianteId: number): Observable<Resultado[]> {
    return this.api.invocar(apiestudianteresultadogetall, { id: String(estudianteId) }, () =>
      this.mock.historial(estudianteId),
    );
  }

  criticasPendientes(): Observable<RespuestaCriticaPendiente[]> {
    return this.api.invocar(apievaluacioncriticapendientegetall, undefined, () =>
      this.mock.criticasPendientes(),
    );
  }

  revisarCritica(id: number, revision: RevisionCritica): Observable<void> {
    return this.api.invocar(apievaluacioncriticaupdate, { id: String(id), body: revision }, () =>
      this.mock.revisarCritica(id, revision),
    );
  }
}
