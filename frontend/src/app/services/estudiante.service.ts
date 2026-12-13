import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiestudiantegetbygrado, apiestudiantegetbyid, apiestudianteinsert } from '../api/functions';
import { ApiClient } from './core/api-client.service';
import { MockBackendService } from './mock/mock-backend.service';
import { Estudiante, EstudianteRegistro, Grado } from './models/dominio.model';

/** Consume los endpoints de estudiantes con el cliente generado por OpenAPI. */
@Injectable({ providedIn: 'root' })
export class EstudianteService {
  private readonly api = inject(ApiClient);
  private readonly mock = inject(MockBackendService);

  listarPorGrado(grado: Grado): Observable<Estudiante[]> {
    return this.api.invocar(apiestudiantegetbygrado, { grado: String(grado) }, () =>
      this.mock.listarEstudiantes(grado),
    );
  }

  obtener(id: number): Observable<Estudiante> {
    return this.api.invocar(apiestudiantegetbyid, { id: String(id) }, () =>
      this.mock.obtenerEstudiante(id),
    );
  }

  registrar(registro: EstudianteRegistro): Observable<Estudiante> {
    return this.api.invocar(apiestudianteinsert, { body: registro }, () =>
      this.mock.registrarEstudiante(registro),
    );
  }
}
