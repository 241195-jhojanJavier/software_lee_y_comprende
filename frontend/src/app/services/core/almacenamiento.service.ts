import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Acceso seguro a localStorage (tolera navegadores sin almacenamiento). */
@Injectable({ providedIn: 'root' })
export class AlmacenamientoService {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage ?? null;

  leer<T>(clave: string): T | null {
    try {
      const valor = this.storage?.getItem(clave) ?? null;
      return valor === null ? null : (JSON.parse(valor) as T);
    } catch {
      return null;
    }
  }

  guardar(clave: string, valor: unknown): void {
    try {
      this.storage?.setItem(clave, JSON.stringify(valor));
    } catch {
      // Almacenamiento lleno o bloqueado: la app sigue funcionando en memoria.
    }
  }

  eliminar(clave: string): void {
    try {
      this.storage?.removeItem(clave);
    } catch {
      // Sin acceso al almacenamiento: nada que limpiar.
    }
  }
}
