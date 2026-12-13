import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { configurarModoSimulado, iniciarSesion } from '../../testing/test-utils';
import { SesionService } from '../services/core/sesion.service';
import { MockBackendService } from '../services/mock/mock-backend.service';
import { EstudianteMenuFacade } from './estudiante-menu.facade';
import { LecturaEvaluacionFacade } from './lectura-evaluacion.facade';
import { LoginFacade } from './login.facade';
import { ResultadosFacade } from './resultados.facade';

describe('Fachadas del estudiante', () => {
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    configurarModoSimulado([LoginFacade, EstudianteMenuFacade, LecturaEvaluacionFacade, ResultadosFacade]);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  describe('LoginFacade', () => {
    let facade: LoginFacade;
    beforeEach(() => {
      facade = TestBed.inject(LoginFacade);
      facade.iniciar();
    });

    it('carga estudiantes del grado seleccionado', () => {
      expect(facade.listaEstudiantes().length).toBeGreaterThan(0);
      facade.seleccionarGrado(4);
      expect(facade.listaEstudiantes().every((e) => e.grado === 4)).toBe(true);
    });

    it('pide la contraseña del estudiante elegido antes de ingresar', () => {
      facade.seleccionarEstudiante(facade.listaEstudiantes()[0]);
      facade.ingresarEstudiante();
      expect(facade.estudianteForm.touched).toBe(true);
      expect(TestBed.inject(SesionService).rol()).toBeNull();

      facade.estudianteForm.setValue({ contrasena: 'incorrecta' });
      facade.ingresarEstudiante();
      expect(facade.error()).toContain('Contraseña incorrecta');

      facade.estudianteForm.setValue({ contrasena: '123456' });
      facade.ingresarEstudiante();
      expect(TestBed.inject(SesionService).rol()).toBe('ESTUDIANTE');
      expect(navegar).toHaveBeenCalledWith(['/estudiante']);
    });

    it('no hace nada si no se eligió estudiante y limpia la selección al cambiar de grado', () => {
      facade.ingresarEstudiante();
      expect(TestBed.inject(SesionService).rol()).toBeNull();
      facade.seleccionarEstudiante(facade.listaEstudiantes()[0]);
      facade.seleccionarGrado(2);
      expect(facade.seleccionado()).toBeNull();
    });

    it('muestra error si el estudiante no existe', () => {
      facade.seleccionarEstudiante({ id: 999, nombres: 'X', grado: 1, puntos: 0, insignias: [] });
      facade.estudianteForm.setValue({ contrasena: '123456' });
      facade.ingresarEstudiante();
      expect(facade.error()).toContain('no está registrado');
    });

    it('registra un estudiante nuevo solo con datos válidos', () => {
      facade.registrarEstudiante();
      expect(facade.registroForm.touched).toBe(true);
      facade.registroForm.setValue({ nombres: 'Nuevo Estudiante', contrasena: 'clave123', confirmar: 'otra123' });
      expect(facade.registroForm.hasError('noCoinciden')).toBe(true);
      facade.registrarEstudiante();
      expect(TestBed.inject(SesionService).sesion()).toBeNull();
      facade.registroForm.setValue({ nombres: 'Nuevo Estudiante', contrasena: 'clave123', confirmar: 'clave123' });
      facade.registrarEstudiante();
      expect(TestBed.inject(SesionService).sesion()?.nombre).toBe('Nuevo Estudiante');
    });

    it('envía al superadministrador a la vista general', () => {
      facade.cambiarModo('DOCENTE');
      facade.docenteForm.setValue({ usuario: 'admin', contrasena: 'admin123' });
      facade.ingresarDocente();
      expect(TestBed.inject(SesionService).rol()).toBe('ADMINISTRADOR');
      expect(navegar).toHaveBeenCalledWith(['/admin']);
    });

    it('valida y autentica al docente', () => {
      facade.cambiarModo('DOCENTE');
      facade.ingresarDocente();
      expect(facade.docenteForm.touched).toBe(true);
      facade.docenteForm.setValue({ usuario: 'docente', contrasena: 'mal' });
      facade.ingresarDocente();
      expect(facade.error()).toContain('incorrectos');
      facade.docenteForm.setValue({ usuario: 'docente', contrasena: 'docente123' });
      facade.ingresarDocente();
      expect(navegar).toHaveBeenCalledWith(['/docente']);
      expect(facade.error()).toBeNull();
    });
  });

  describe('EstudianteMenuFacade', () => {
    let facade: EstudianteMenuFacade;
    beforeEach(() => {
      iniciarSesion('ESTUDIANTE', 1);
      facade = TestBed.inject(EstudianteMenuFacade);
      facade.cargar();
    });

    it('carga estudiante, catálogo del grado, progreso y retos', () => {
      expect(facade.estudiante()?.id).toBe(1);
      expect(facade.lecturasDelGrado().every((l) => l.grado === 1)).toBe(true);
      expect(facade.completadas().has(1)).toBe(true);
      expect(facade.nivel().nombre).toBe('Lector Inicial');
      expect(facade.retos()).toHaveLength(4);
    });

    it('solo muestra lecturas del grado del estudiante', () => {
      expect(facade.grado()).toBe(1);
      expect(facade.lecturasFiltradas().every((l) => l.grado === 1)).toBe(true);
    });

    it('filtra el catálogo por texto, área y dificultad', () => {
      iniciarSesion('ESTUDIANTE', 5);
      facade.cargar();
      expect(facade.grado()).toBe(3);
      facade.filtrosForm.patchValue({ busqueda: 'papa' });
      expect(facade.lecturasFiltradas().map((l) => l.id)).toEqual([5]);
      facade.filtrosForm.patchValue({ busqueda: '', area: 'Comunicación', dificultad: 'AVANZADA' });
      expect(facade.lecturasFiltradas().map((l) => l.id)).toEqual([6]);
      facade.limpiarFiltros();
      expect(facade.lecturasFiltradas()).toHaveLength(2);
    });

    it('navega a una lectura solo si hay id', () => {
      facade.leer(null);
      expect(navegar).not.toHaveBeenCalled();
      facade.leer(2);
      expect(navegar).toHaveBeenCalledWith(['/estudiante/lectura', 2]);
    });

    it('informa errores de carga', () => {
      iniciarSesion('ESTUDIANTE', 999);
      facade.cargar();
      expect(facade.error()).toBeTruthy();
    });
  });

  describe('LecturaEvaluacionFacade', () => {
    let facade: LecturaEvaluacionFacade;
    beforeEach(() => {
      iniciarSesion('ESTUDIANTE', 2);
      facade = TestBed.inject(LecturaEvaluacionFacade);
      facade.cargar(1);
    });

    it('prepara un control por pregunta separando objetivas y críticas', () => {
      expect(Object.keys(facade.form.controls)).toHaveLength(4);
      expect(facade.preguntasObjetivas()).toHaveLength(3);
      expect(facade.preguntasCriticas()).toHaveLength(1);
    });

    it('impide enviar respuestas incompletas', () => {
      facade.enviar();
      expect(facade.error()).toContain('Responde todas');
      expect(facade.invalida(facade.preguntasCriticas()[0])).toBe(true);
    });

    it('envía respuestas y navega a resultados', () => {
      facade.preguntasObjetivas().forEach((p) => facade.form.get(facade.clave(p))?.setValue('1'));
      facade.form.get(facade.clave(facade.preguntasCriticas()[0]))?.setValue('Opino que el colibrí fue muy valiente.');
      facade.enviar();
      expect(navegar).toHaveBeenCalledWith(['/estudiante/resultados', expect.any(Number)]);
      expect(facade.enviando()).toBe(true);
    });

    it('muestra el error del servidor al enviar', () => {
      vi.spyOn(TestBed.inject(MockBackendService), 'evaluar').mockImplementation(() => {
        throw new Error('Servidor caído');
      });
      Object.values(facade.form.controls).forEach((c) => c.setValue('0 respuesta suficientemente larga'));
      facade.enviar();
      expect(facade.error()).toBe('Servidor caído');
      expect(facade.enviando()).toBe(false);
    });

    it('bloquea lecturas de otro grado', () => {
      facade.cargar(5);
      expect(facade.lectura()).toBeNull();
      expect(facade.error()).toContain('no corresponde a tu grado');
    });

    it('informa lecturas inexistentes y permite volver', () => {
      facade.cargar(999);
      expect(facade.error()).toContain('no existe');
      facade.volver();
      expect(navegar).toHaveBeenCalledWith(['/estudiante']);
    });
  });

  describe('ResultadosFacade', () => {
    let facade: ResultadosFacade;
    beforeEach(() => {
      facade = TestBed.inject(ResultadosFacade);
    });

    it('carga el resultado con calificativo y desglose', () => {
      facade.cargar(1);
      expect(facade.resultado()?.id).toBe(1);
      expect(facade.calificativo()).not.toBeNull();
      expect(facade.niveles()[0].etiqueta).toBe('Literal');
      expect(facade.tienePendientes()).toBe(true);
      facade.repetir();
      expect(navegar).toHaveBeenCalledWith(['/estudiante/lectura', 1]);
    });

    it('maneja resultados inexistentes', () => {
      expect(facade.calificativo()).toBeNull();
      facade.repetir();
      expect(navegar).not.toHaveBeenCalled();
      facade.cargar(999);
      expect(facade.error()).toBeTruthy();
      facade.volverAlMenu();
      expect(navegar).toHaveBeenCalledWith(['/estudiante']);
    });
  });
});
