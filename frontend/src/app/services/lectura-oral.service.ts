import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apilecturaoralgetbyestudiante, apilecturaoralinsert } from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { EnvioLecturaOral, ResultadoLecturaOral } from './models/evaluacion.model';

/** Consume los endpoints de lectura en voz alta con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class LecturaOralService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  registrar(envio: EnvioLecturaOral): Observable<ResultadoLecturaOral> {
    return this.api.invocar(apilecturaoralinsert, { body: envio }, () =>
      this.mock.registrarLecturaOral(envio),
    );
  }

  historial(estudianteId: number): Observable<ResultadoLecturaOral[]> {
    return this.api.invocar(apilecturaoralgetbyestudiante, { id: String(estudianteId) }, () =>
      this.mock.historialLecturaOral(estudianteId),
    );
  }
}
