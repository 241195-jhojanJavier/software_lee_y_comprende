import { Injectable, computed, inject, signal } from '@angular/core';
import { Sesion } from '../models/dominio.model';
import { AlmacenamientoService } from './almacenamiento.service';

const CLAVE_SESION = 'lyc-sesion';

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly almacenamiento = inject(AlmacenamientoService);
  private readonly actual = signal<Sesion | null>(this.almacenamiento.leer<Sesion>(CLAVE_SESION));

  readonly sesion = this.actual.asReadonly();
  readonly token = computed(() => this.actual()?.token ?? null);
  readonly rol = computed(() => this.actual()?.rol ?? null);
  readonly autenticado = computed(() => this.actual() !== null);

  iniciar(sesion: Sesion): void {
    this.actual.set(sesion);
    this.almacenamiento.guardar(CLAVE_SESION, sesion);
  }

  cerrar(): void {
    this.actual.set(null);
    this.almacenamiento.eliminar(CLAVE_SESION);
  }
}
