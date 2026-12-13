import { TestBed } from '@angular/core/testing';
import type { jsPDF } from 'jspdf';
import { CARGADOR_MOTOR_PDF, MotorPdf, PdfExportService } from './pdf-export.service';

describe('PdfExportService', () => {
  it('genera el documento con título, tabla institucional y lo descarga', async () => {
    const documento = {
      setTextColor: vi.fn(),
      setFontSize: vi.fn(),
      text: vi.fn(),
      save: vi.fn(),
    };
    const motor: MotorPdf = {
      crearDocumento: () => documento as unknown as jsPDF,
      dibujarTabla: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: CARGADOR_MOTOR_PDF, useValue: () => Promise.resolve(motor) }],
    });

    await TestBed.inject(PdfExportService).exportarTabla({
      titulo: 'Título',
      subtitulo: 'Sub',
      columnas: ['A'],
      filas: [['1']],
      archivo: 'reporte.pdf',
    });

    expect(documento.text).toHaveBeenCalledWith('Título', 14, 16);
    expect(motor.dibujarTabla).toHaveBeenCalledWith(
      documento,
      expect.objectContaining({ head: [['A']], body: [['1']] }),
    );
    expect(documento.save).toHaveBeenCalledWith('reporte.pdf');
  });

  it('genera un documento con resumen y varias tablas', async () => {
    const documento = {
      setTextColor: vi.fn(),
      setFontSize: vi.fn(),
      text: vi.fn(),
      addPage: vi.fn(),
      save: vi.fn(),
      lastAutoTable: { finalY: 190 },
    };
    const motor: MotorPdf = {
      crearDocumento: () => documento as unknown as jsPDF,
      dibujarTabla: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: CARGADOR_MOTOR_PDF, useValue: () => Promise.resolve(motor) }],
    });

    await TestBed.inject(PdfExportService).exportarDocumento({
      titulo: 'Ficha',
      subtitulo: 'Ana',
      lineas: ['Promedio: 15'],
      tablas: [
        { titulo: 'Niveles', columnas: ['A'], filas: [['1']] },
        { titulo: 'Historial', columnas: ['B'], filas: [['2']] },
      ],
      archivo: 'ficha.pdf',
    });

    expect(documento.text).toHaveBeenCalledWith('Promedio: 15', 14, 31);
    expect(documento.text).toHaveBeenCalledWith('Niveles', 14, expect.any(Number));
    expect(motor.dibujarTabla).toHaveBeenCalledTimes(2);
    expect(documento.addPage).toHaveBeenCalled();
    expect(documento.save).toHaveBeenCalledWith('ficha.pdf');
  });
});
