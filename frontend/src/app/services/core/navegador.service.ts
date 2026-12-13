import { DOCUMENT, Injectable, inject } from '@angular/core';

/** Envoltorio de las APIs nativas del navegador (imprimir, confirmar). */
@Injectable({ providedIn: 'root' })
export class NavegadorService {
  private readonly ventana = inject(DOCUMENT).defaultView;

  imprimir(): void {
    this.ventana?.print();
  }

  confirmar(mensaje: string): boolean {
    return this.ventana?.confirm(mensaje) ?? false;
  }

  /** Descarga un archivo de texto generado en el navegador. */
  descargar(nombre: string, contenido: string, tipo = 'text/plain'): void {
    const documento = this.ventana?.document;
    if (!documento) {
      return;
    }
    const url = URL.createObjectURL(new Blob([contenido], { type: `${tipo};charset=utf-8` }));
    const enlace = documento.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    URL.revokeObjectURL(url);
  }
}
