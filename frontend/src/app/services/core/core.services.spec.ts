import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AlmacenamientoService } from './almacenamiento.service';
import { ConexionService } from './conexion.service';
import { LoadingService } from './loading.service';
import { NavegadorService } from './navegador.service';
import { NotificacionService } from './notificacion.service';
import { SesionService } from './sesion.service';

describe('Servicios core', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  describe('NotificacionService', () => {
    afterEach(() => vi.useRealTimers());

    it('muestra y cierra notificaciones automáticamente', () => {
      vi.useFakeTimers();
      const servicio = TestBed.inject(NotificacionService);
      servicio.exito('ok');
      servicio.error('falla');
      expect(servicio.notificaciones().map((n) => n.tipo)).toEqual(['exito', 'error']);
      vi.advanceTimersByTime(5000);
      expect(servicio.notificaciones()).toHaveLength(0);
    });

    it('cierra una notificación manualmente', () => {
      const servicio = TestBed.inject(NotificacionService);
      servicio.mostrar('info', 'hola');
      servicio.cerrar(servicio.notificaciones()[0].id);
      expect(servicio.notificaciones()).toEqual([]);
    });
  });

  describe('LoadingService', () => {
    it('cuenta peticiones activas sin bajar de cero', () => {
      const loading = TestBed.inject(LoadingService);
      loading.iniciar();
      loading.iniciar();
      loading.finalizar();
      expect(loading.cargando()).toBe(true);
      loading.finalizar();
      loading.finalizar();
      expect(loading.cargando()).toBe(false);
    });
  });

  describe('ConexionService', () => {
    it('activa el modo simulado una sola vez', () => {
      const conexion = TestBed.inject(ConexionService);
      const notificaciones = TestBed.inject(NotificacionService);
      conexion.activarModoSimulado();
      conexion.activarModoSimulado();
      expect(conexion.modoSimulado()).toBe(true);
      expect(notificaciones.notificaciones()).toHaveLength(1);
    });
  });

  describe('AlmacenamientoService', () => {
    it('guarda, lee y elimina valores JSON', () => {
      const almacenamiento = TestBed.inject(AlmacenamientoService);
      almacenamiento.guardar('clave', { a: 1 });
      expect(almacenamiento.leer<{ a: number }>('clave')).toEqual({ a: 1 });
      almacenamiento.eliminar('clave');
      expect(almacenamiento.leer('clave')).toBeNull();
    });

    it('devuelve null ante JSON inválido', () => {
      localStorage.setItem('roto', '{no-json');
      expect(TestBed.inject(AlmacenamientoService).leer('roto')).toBeNull();
    });

    it('tolera un almacenamiento que lanza errores', () => {
      const almacenamiento = TestBed.inject(AlmacenamientoService);
      const falla = () => {
        throw new Error('bloqueado');
      };
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(falla);
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(falla);
      expect(() => almacenamiento.guardar('x', 1)).not.toThrow();
      expect(() => almacenamiento.eliminar('x')).not.toThrow();
      vi.restoreAllMocks();
    });
  });

  describe('SesionService', () => {
    it('inicia y cierra sesión persistiendo en localStorage', () => {
      const sesion = TestBed.inject(SesionService);
      sesion.iniciar({ token: 't', rol: 'DOCENTE', nombre: 'Doc', usuarioId: 1 });
      expect(sesion.token()).toBe('t');
      expect(sesion.rol()).toBe('DOCENTE');
      expect(sesion.autenticado()).toBe(true);
      expect(localStorage.getItem('lyc-sesion')).toContain('"t"');
      sesion.cerrar();
      expect(sesion.token()).toBeNull();
      expect(sesion.rol()).toBeNull();
    });
  });

  describe('NavegadorService', () => {
    it('delega imprimir y confirmar a la ventana', () => {
      const ventana = TestBed.inject(DOCUMENT).defaultView as Window;
      const print = vi.spyOn(ventana, 'print').mockImplementation(() => undefined);
      vi.spyOn(ventana, 'confirm').mockReturnValue(true);
      const navegador = TestBed.inject(NavegadorService);
      navegador.imprimir();
      expect(print).toHaveBeenCalled();
      expect(navegador.confirmar('¿Seguro?')).toBe(true);
      vi.restoreAllMocks();
    });
  });
});
