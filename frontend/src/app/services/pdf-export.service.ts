import { Injectable, InjectionToken, inject } from '@angular/core';
import type { jsPDF } from 'jspdf';
import type { UserOptions } from 'jspdf-autotable';

export interface MotorPdf {
  crearDocumento(): jsPDF;
  dibujarTabla(documento: jsPDF, opciones: UserOptions): void;
}

export interface TablaPdf {
  titulo: string;
  subtitulo: string;
  columnas: string[];
  filas: (string | number)[][];
  archivo: string;
}

/** Carga diferida de jsPDF para no inflar el bundle inicial. */
export async function cargarMotorPdf(): Promise<MotorPdf> {
  const [{ jsPDF: Documento }, { autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return {
    crearDocumento: () => new Documento({ orientation: 'landscape' }),
    dibujarTabla: (documento, opciones) => autoTable(documento, opciones),
  };
}

export const CARGADOR_MOTOR_PDF = new InjectionToken<() => Promise<MotorPdf>>(
  'CARGADOR_MOTOR_PDF',
  { providedIn: 'root', factory: () => cargarMotorPdf },
);

const GUINDA: [number, number, number] = [109, 26, 54];
const DORADO_SUAVE: [number, number, number] = [250, 244, 225];

@Injectable({ providedIn: 'root' })
export class PdfExportService {
  private readonly cargarMotor = inject(CARGADOR_MOTOR_PDF);

  async exportarTabla(tabla: TablaPdf): Promise<void> {
    const motor = await this.cargarMotor();
    const documento = motor.crearDocumento();
    documento.setTextColor(...GUINDA);
    documento.setFontSize(16);
    documento.text(tabla.titulo, 14, 16);
    documento.setFontSize(10);
    documento.setTextColor(60, 60, 60);
    documento.text(tabla.subtitulo, 14, 23);
    motor.dibujarTabla(documento, {
      head: [tabla.columnas],
      body: tabla.filas,
      startY: 28,
      headStyles: { fillColor: GUINDA, textColor: 255 },
      alternateRowStyles: { fillColor: DORADO_SUAVE },
      styles: { fontSize: 9 },
    });
    documento.save(tabla.archivo);
  }

  /** Documento con resumen en texto y varias tablas con su propio título. */
  async exportarDocumento(contenido: DocumentoPdf): Promise<void> {
    const motor = await this.cargarMotor();
    const documento = motor.crearDocumento();
    const altoPagina = documento.internal?.pageSize?.getHeight?.() ?? 210;
    const anchoUtil = (documento.internal?.pageSize?.getWidth?.() ?? 297) - 28;

    documento.setTextColor(...GUINDA);
    documento.setFontSize(16);
    documento.text(contenido.titulo, 14, 16);
    documento.setFontSize(11);
    documento.setTextColor(60, 60, 60);
    documento.text(contenido.subtitulo, 14, 23);

    let y = 31;
    documento.setFontSize(10);
    contenido.lineas.forEach((linea) => {
      const partes: string[] = documento.splitTextToSize?.(linea, anchoUtil) ?? [linea];
      partes.forEach((parte) => {
        documento.text(parte, 14, y);
        y += 5;
      });
    });

    contenido.tablas.forEach((tabla) => {
      y += 4;
      if (y > altoPagina - 30) {
        documento.addPage();
        y = 16;
      }
      documento.setFontSize(12);
      documento.setTextColor(...GUINDA);
      documento.text(tabla.titulo, 14, y);
      motor.dibujarTabla(documento, {
        head: [tabla.columnas],
        body: tabla.filas,
        startY: y + 3,
        headStyles: { fillColor: GUINDA, textColor: 255 },
        alternateRowStyles: { fillColor: DORADO_SUAVE },
        styles: { fontSize: 9 },
      });
      const final = (documento as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY;
      y = (final ?? y + 10) + 6;
    });

    documento.save(contenido.archivo);
  }
}

export interface SeccionTablaPdf {
  titulo: string;
  columnas: string[];
  filas: (string | number)[][];
}

export interface DocumentoPdf {
  titulo: string;
  subtitulo: string;
  lineas: string[];
  tablas: SeccionTablaPdf[];
  archivo: string;
}
