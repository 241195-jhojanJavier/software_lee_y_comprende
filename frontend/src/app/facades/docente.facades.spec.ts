import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { configurarModoSimulado, iniciarSesion } from '../../testing/test-utils';
import { NavegadorService } from '../services/core/navegador.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { MockBackendService } from '../services/mock/mock-backend.service';
import { PdfExportService } from '../services/pdf-export.service';
import { rolGuard } from './guards/rol.guard';
import { LecturasCrudFacade } from './lecturas-crud.facade';
import { RevisionCriticaFacade } from './revision-critica.facade';
import { FichaEstudianteFacade } from './ficha-estudiante.facade';
import { SeguimientoFacade, aFila } from './seguimiento.facade';
import { ShellFacade } from './shell.facade';

describe('Fachadas del docente', () => {
  let notificaciones: NotificacionService;
  let navegador: NavegadorService;

  beforeEach(() => {
    configurarModoSimulado([LecturasCrudFacade, RevisionCriticaFacade, SeguimientoFacade, FichaEstudianteFacade]);
    notificaciones = TestBed.inject(NotificacionService);
    navegador = TestBed.inject(NavegadorService);
  });

  const ultimoMensaje = () => notificaciones.notificaciones().at(-1)?.mensaje ?? '';

  describe('LecturasCrudFacade', () => {
    let facade: LecturasCrudFacade;
    beforeEach(() => {
      facade = TestBed.inject(LecturasCrudFacade);
      facade.cargar();
    });

    it('lista y filtra lecturas por grado', () => {
      expect(facade.lecturas().length).toBe(10);
      facade.filtroGrado.set(2);
      expect(facade.lecturasFiltradas().every((l) => l.grado === 2)).toBe(true);
    });

    it('crea una lectura nueva', () => {
      facade.nuevo();
      expect(facade.formularioVisible()).toBe(true);
      facade.guardar();
      expect(ultimoMensaje()).toContain('Revisa los campos');
      facade.form.patchValue({ titulo: 'Lectura nueva', texto: 'x'.repeat(60) });
      facade.preguntas.at(0).patchValue({ enunciado: '¿Pregunta?', opciones: ['a', 'b', '', ''], respuestaCorrecta: 0 });
      facade.agregarPregunta('CRITICA');
      facade.preguntas.at(1).patchValue({ enunciado: '¿Tu opinión?' });
      facade.guardar();
      expect(ultimoMensaje()).toBe('Lectura creada correctamente.');
      expect(facade.lecturas()).toHaveLength(11);
      expect(facade.formularioVisible()).toBe(false);
    });

    it('edita, quita preguntas y actualiza una lectura', () => {
      facade.editar(facade.lecturas()[0]);
      expect(facade.editandoId()).toBe(1);
      expect(facade.preguntas.length).toBe(4);
      facade.quitarPregunta(3);
      facade.guardar();
      expect(ultimoMensaje()).toBe('Lectura actualizada.');
      expect(facade.lecturas()[0].preguntas).toHaveLength(3);
    });

    it('informa errores al guardar', () => {
      vi.spyOn(TestBed.inject(MockBackendService), 'actualizarLectura').mockImplementation(() => {
        throw new Error('No se pudo guardar');
      });
      facade.editar(facade.lecturas()[0]);
      facade.guardar();
      expect(ultimoMensaje()).toBe('No se pudo guardar');
      expect(facade.guardando()).toBe(false);
      facade.cancelar();
      expect(facade.editandoId()).toBeNull();
    });

    it('importa una lectura desde archivo y la deja lista para guardar', async () => {
      facade.nuevo();
      facade.alternarImportacion();
      expect(facade.importacionAbierta()).toBe(true);
      const contenido =
        'Título: El cóndor\nGrado: 3\nDificultad: Avanzada\nTexto:\n' +
        'El cóndor andino vuela muy alto sobre las montañas y cuida de sus crías con paciencia.\n' +
        'Preguntas:\n[LITERAL] ¿Dónde vuela el cóndor?\n*a) Sobre las montañas\nb) En el mar\n[CRITICA] ¿Qué opinas del cóndor?';
      await facade.importarArchivo(new File([contenido], 'condor.txt'));
      expect(facade.form.getRawValue()).toMatchObject({ titulo: 'El cóndor', grado: 3, dificultad: 'AVANZADA' });
      expect(facade.preguntas.length).toBe(2);
      expect(facade.importacion()).toMatchObject({ origen: 'condor.txt', preguntas: 2, avisos: [] });
      expect(facade.importacionAbierta()).toBe(false);
      facade.guardar();
      expect(ultimoMensaje()).toBe('Lectura creada correctamente.');
    });

    it('importa texto pegado, rechaza archivos inválidos y descarga la plantilla', async () => {
      facade.nuevo();
      facade.textoPegado.setValue('Solo un título');
      facade.importarTextoPegado();
      expect(facade.importacion()?.avisos.length).toBeGreaterThan(0);
      expect(facade.preguntas.length).toBe(1);

      facade.textoPegado.setValue('   ');
      facade.importarTextoPegado();
      expect(facade.errorImportacion()).toContain('vacío');

      await facade.importarArchivo(new File(['x'], 'lectura.docx'));
      expect(facade.errorImportacion()).toContain('Formato no admitido');
      await facade.importarArchivo(new File(['x'.repeat(1024 * 1024 + 1)], 'grande.txt'));
      expect(facade.errorImportacion()).toContain('1 MB');
      await facade.importarArchivo(new File(['{ roto'], 'mal.json'));
      expect(facade.errorImportacion()).toContain('formato válido');
      await facade.importarArchivo(undefined);

      const descargar = vi.spyOn(navegador, 'descargar').mockImplementation(() => undefined);
      facade.descargarPlantilla();
      expect(descargar).toHaveBeenCalledWith('plantilla-lectura.txt', expect.stringContaining('Preguntas:'));

      facade.editar(facade.lecturas()[0]);
      expect(facade.errorImportacion()).toBeNull();
    });

    it('elimina solo tras confirmar', () => {
      const confirmar = vi.spyOn(navegador, 'confirmar').mockReturnValue(false);
      facade.eliminar(facade.lecturas()[0]);
      expect(facade.lecturas()).toHaveLength(10);
      confirmar.mockReturnValue(true);
      facade.eliminar(facade.lecturas()[0]);
      expect(facade.lecturas()).toHaveLength(9);
      vi.spyOn(TestBed.inject(MockBackendService), 'eliminarLectura').mockImplementation(() => {
        throw new Error('Bloqueada');
      });
      facade.eliminar(facade.lecturas()[0]);
      expect(ultimoMensaje()).toBe('Bloqueada');
    });
  });

  describe('RevisionCriticaFacade', () => {
    it('carga pendientes y califica con comentario', () => {
      const facade = TestBed.inject(RevisionCriticaFacade);
      facade.cargar();
      expect(facade.pendientes()).toHaveLength(3);
      const primera = facade.pendientes()[0];
      facade.comentario(primera.id).setValue('Buen trabajo');
      facade.calificar(primera, 1);
      expect(facade.pendientes()).toHaveLength(2);
      expect(ultimoMensaje()).toContain(primera.estudianteNombre);
      facade.calificar(primera, 1);
      expect(ultimoMensaje()).toContain('ya fue revisada');
    });

    it('notifica errores de carga', () => {
      vi.spyOn(TestBed.inject(MockBackendService), 'criticasPendientes').mockImplementation(() => {
        throw new Error('Sin acceso');
      });
      TestBed.inject(RevisionCriticaFacade).cargar();
      expect(ultimoMensaje()).toBe('Sin acceso');
    });
  });

  describe('SeguimientoFacade', () => {
    let facade: SeguimientoFacade;
    beforeEach(() => {
      facade = TestBed.inject(SeguimientoFacade);
      facade.cargar();
    });

    it('construye filas con dificultad predominante y resumen', () => {
      expect(facade.filas()).toHaveLength(7);
      const luis = facade.filas().find((f) => f.estudianteId === 2);
      expect(luis?.predominante).toBe('INFERENCIAL');
      expect(luis?.lecturaOral).toBe(72.9);
      expect(luis?.intentosOrales).toBe(1);
      expect(facade.filas().find((f) => f.estudianteId === 4)?.lecturaOral).toBeNull();
      expect(facade.resumen().lecturaOral).toBeGreaterThan(0);
      expect(facade.resumen().estudiantes).toBe(7);
      expect(facade.resumen().promedio).toBeGreaterThan(0);
    });

    it('filtra por texto, grado y dificultad', () => {
      facade.filtrosForm.patchValue({ busqueda: 'rosa' });
      expect(facade.filas()).toHaveLength(1);
      facade.filtrosForm.patchValue({ busqueda: '', grado: 2, predominante: 'NINGUNA' });
      expect(facade.filas().map((f) => f.estudianteId)).toEqual([3]);
      facade.limpiarFiltros();
      facade.filtrosForm.patchValue({ grado: 5, predominante: 'LITERAL' });
      expect(facade.filas()).toHaveLength(1);
      facade.filtrosForm.patchValue({ grado: 2, predominante: 'SIN_DATOS' });
      expect(facade.filas()[0].nombre).toContain('Jorge');
    });

    it('calcula promedio cero si no hay lecturas', () => {
      facade.filtrosForm.patchValue({ predominante: 'SIN_DATOS' });
      expect(facade.resumen().promedio).toBe(0);
    });

    it('exporta el PDF e imprime', async () => {
      const exportar = vi.spyOn(TestBed.inject(PdfExportService), 'exportarTabla').mockResolvedValue();
      const imprimir = vi.spyOn(navegador, 'imprimir').mockImplementation(() => undefined);
      await facade.exportarPdf();
      expect(exportar).toHaveBeenCalledWith(
        expect.objectContaining({ archivo: 'seguimiento-lectura.pdf', columnas: expect.any(Array) }),
      );
      expect(ultimoMensaje()).toBe('Reporte PDF generado.');
      exportar.mockRejectedValue(new Error('x'));
      await facade.exportarPdf();
      expect(ultimoMensaje()).toBe('No se pudo generar el PDF.');
      expect(facade.exportando()).toBe(false);
      facade.imprimir();
      expect(imprimir).toHaveBeenCalled();
    });

    it('notifica errores de carga', () => {
      vi.spyOn(TestBed.inject(MockBackendService), 'seguimiento').mockImplementation(() => {
        throw new Error('Sin reporte');
      });
      facade.cargar();
      expect(ultimoMensaje()).toBe('Sin reporte');
    });

    it('aFila tolera registros sin desglose', () => {
      const fila = aFila({ estudianteId: 1, estudianteNombre: 'A', grado: 1, lecturasCompletadas: 0, promedio: 0, desglose: [] });
      expect(fila.literal).toBeNull();
      expect(fila.lecturaOral).toBeNull();
      expect(fila.intentosOrales).toBe(0);
      expect(fila.predominante).toBe('SIN_DATOS');
    });
  });

  describe('FichaEstudianteFacade', () => {
    let facade: FichaEstudianteFacade;
    const fila = (estudianteId: number) => {
      const seguimiento = TestBed.inject(SeguimientoFacade);
      seguimiento.cargar();
      const encontrada = seguimiento.filas().find((f) => f.estudianteId === estudianteId);
      if (!encontrada) {
        throw new Error('Fila no encontrada');
      }
      return encontrada;
    };

    beforeEach(() => {
      facade = TestBed.inject(FichaEstudianteFacade);
    });

    it('abre la ficha con estadísticas personalizadas y la cierra', () => {
      facade.abrir(fila(2));
      expect(facade.abierta()).toBe(true);
      expect(facade.cargando()).toBe(false);
      expect(facade.estudiante()?.nombres).toContain('Luis');
      expect(facade.historial()).toHaveLength(1);
      expect(facade.promedio()).toBe(facade.historial()[0].nota);
      expect(facade.mejorNota()).toBe(facade.peorNota());
      expect(facade.tendencia().tipo).toBe('SIN_DATOS');
      expect(facade.niveles().map((n) => n.tipo)).toEqual(['LITERAL', 'INFERENCIAL', 'CRITICA']);
      expect(facade.predominante()).toBe('INFERENCIAL');
      expect(facade.distribucion().reduce((s, d) => s + d.cantidad, 0)).toBe(1);
      expect(facade.recomendaciones().some((r) => r.includes('inferencia'))).toBe(true);
      expect(facade.oral()).toMatchObject({ intentos: 1, promedio: 72.9, nivel: 'PROCESO', tendencia: 'SIN_DATOS' });
      expect(facade.oralesRecientes()).toHaveLength(1);
      expect(facade.recomendaciones().some((r) => r.includes('voz alta'))).toBe(true);
      expect(facade.evaluaciones()[0].calificativo.codigo).toBeTruthy();
      facade.cerrar();
      expect(facade.abierta()).toBe(false);
    });

    it('calcula la tendencia con varias lecturas', () => {
      const mock = TestBed.inject(MockBackendService);
      mock.registrarLecturaOral({ lecturaId: 1, estudianteId: 2, palabrasTotal: 50, correctas: 30, aproximadas: 0, omitidas: 20, duracionSegundos: 60 });
      mock.registrarLecturaOral({ lecturaId: 1, estudianteId: 2, palabrasTotal: 50, correctas: 10, aproximadas: 0, omitidas: 40, duracionSegundos: 60 });
      const lectura = mock.obtenerLectura(1);
      const enviar = (correcta: boolean) =>
        mock.evaluar({
          lecturaId: 1,
          estudianteId: 2,
          respuestas: lectura.preguntas.map((p) => ({
            preguntaId: p.id,
            opcion: correcta ? p.respuestaCorrecta : ((p.respuestaCorrecta ?? 0) + 1) % 4,
            texto: p.tipo === 'CRITICA' ? 'Opinión suficientemente larga' : null,
          })),
        });
      enviar(false);
      enviar(true);
      facade.abrir(fila(2));
      expect(facade.historial()).toHaveLength(3);
      expect(facade.tendencia().tipo).toBe('MEJORA');
      expect(facade.oral()).toMatchObject({ intentos: 3, ultima: 20, tendencia: 'BAJA', nivel: 'INICIO' });
      expect(facade.recomendaciones().some((r) => r.includes('por revisar'))).toBe(true);
    });

    it('recomienda empezar si no hay lecturas y muestra errores', () => {
      facade.abrir(fila(4));
      expect(facade.historial()).toHaveLength(0);
      expect(facade.calificativoPromedio()).toBeNull();
      expect(facade.ultimaNota()).toBeNull();
      expect(facade.recomendaciones()[0]).toContain('primera lectura');
      expect(facade.oral()).toBeNull();

      vi.spyOn(TestBed.inject(MockBackendService), 'historial').mockImplementation(() => {
        throw new Error('Sin historial');
      });
      facade.abrir(fila(1));
      expect(facade.error()).toBe('Sin historial');
      expect(facade.cargando()).toBe(false);
    });

    it('exporta la ficha en PDF', async () => {
      const exportar = vi.spyOn(TestBed.inject(PdfExportService), 'exportarDocumento').mockResolvedValue();
      await facade.exportarPdf();
      expect(exportar).not.toHaveBeenCalled();
      facade.abrir(fila(1));
      await facade.exportarPdf();
      expect(exportar).toHaveBeenCalledWith(
        expect.objectContaining({ archivo: 'ficha-ana-quispe-mamani.pdf', tablas: expect.any(Array) }),
      );
      expect(ultimoMensaje()).toBe('Ficha PDF generada.');
      exportar.mockRejectedValue(new Error('x'));
      await facade.exportarPdf();
      expect(ultimoMensaje()).toBe('No se pudo generar el PDF.');
      expect(facade.exportando()).toBe(false);
    });
  });

  describe('ShellFacade y rolGuard', () => {
    it('cierra la sesión y vuelve al login', () => {
      iniciarSesion('DOCENTE');
      const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
      const shell = TestBed.inject(ShellFacade);
      notificaciones.mostrar('info', 'x');
      shell.cerrarNotificacion(notificaciones.notificaciones()[0].id);
      shell.cerrarSesion();
      expect(shell.sesion()).toBeNull();
      expect(navegar).toHaveBeenCalledWith(['/login']);
    });

    it('permite o redirige según el rol', () => {
      const evaluar = () => TestBed.runInInjectionContext(() => rolGuard('DOCENTE')({} as never, {} as never));
      expect(evaluar()).toBeInstanceOf(UrlTree);
      iniciarSesion('DOCENTE');
      expect(evaluar()).toBe(true);
    });
  });
});
