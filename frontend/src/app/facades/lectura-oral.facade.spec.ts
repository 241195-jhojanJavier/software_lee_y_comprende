import { TestBed } from '@angular/core/testing';
import { configurarModoSimulado, iniciarSesion } from '../../testing/test-utils';
import {
  ErrorReconocimiento,
  EventosVoz,
  ReconocimientoVozService,
} from '../services/core/reconocimiento-voz.service';
import { MockBackendService } from '../services/mock/mock-backend.service';
import { Lectura } from '../services/models/dominio.model';
import { LecturaOralFacade } from './lectura-oral.facade';

describe('LecturaOralFacade', () => {
  let facade: LecturaOralFacade;
  let eventos: EventosVoz | null;
  let voz: {
    soportado: ReturnType<typeof vi.fn>;
    solicitarMicrofono: ReturnType<typeof vi.fn>;
    iniciar: ReturnType<typeof vi.fn>;
  };
  const detener = vi.fn();

  const lectura: Lectura = {
    id: 2,
    titulo: 'Prueba',
    area: 'Comunicación',
    dificultad: 'BASICA',
    grado: 1,
    texto: 'El pequeño colibrí llevaba gotas de agua.',
    preguntas: [],
  };

  beforeEach(() => {
    eventos = null;
    voz = {
      soportado: vi.fn().mockReturnValue(true),
      solicitarMicrofono: vi.fn().mockResolvedValue(undefined),
      iniciar: vi.fn((e: EventosVoz) => {
        eventos = e;
        return { detener };
      }),
    };
    configurarModoSimulado([LecturaOralFacade, { provide: ReconocimientoVozService, useValue: voz }]);
    iniciarSesion('ESTUDIANTE', 2);
    facade = TestBed.inject(LecturaOralFacade);
    facade.configurar(lectura);
  });

  it('escucha, resalta en tiempo real y guarda el resultado al detener', async () => {
    expect(facade.activa()).toBe(false);
    await facade.iniciar();
    expect(facade.escuchando()).toBe(true);
    expect(facade.estados().every((e) => e === 'PENDIENTE')).toBe(true);

    eventos?.alResultado('el pequeño colibri', 'lleba');
    expect(facade.estados().slice(0, 4)).toEqual(['CORRECTA', 'CORRECTA', 'CORRECTA', 'APROXIMADA']);
    expect(facade.estados()[4]).toBe('PENDIENTE');
    expect(facade.avance()).toBe(57);
    const palabra = facade.segmentos().find((s) => s.texto === 'colibrí');
    expect(palabra && facade.estadoDe(palabra)).toBe('CORRECTA');
    expect(facade.estadoDe({ texto: ' ', indice: null })).toBeNull();

    eventos?.alResultado('el pequeño colibri lleba', 'agua');
    facade.alternar(); // detener
    expect(detener).toHaveBeenCalled();
    expect(facade.estado()).toBe('FINALIZADO');
    expect(facade.estados()).toEqual(['CORRECTA', 'CORRECTA', 'CORRECTA', 'APROXIMADA', 'OMITIDA', 'OMITIDA', 'CORRECTA']);
    expect(facade.resumen().precision).toBe(64.3);
    expect(facade.fluidez()).toBe('PROCESO');
    expect(facade.guardado()?.precision).toBe(64.3);
    expect(TestBed.inject(MockBackendService).historialLecturaOral(2).length).toBe(2);
  });

  it('avisa si no se escuchó ninguna palabra y no guarda', async () => {
    await facade.iniciar();
    facade.detener();
    expect(facade.error()).toContain('No se escuchó');
    expect(facade.guardado()).toBeNull();
    facade.detener(); // ya no está escuchando
    facade.reiniciar();
    expect(facade.estado()).toBe('INACTIVO');
  });

  it('muestra errores de soporte, permisos y del reconocedor', async () => {
    voz.soportado.mockReturnValue(false);
    await facade.iniciar();
    expect(facade.error()).toContain('Chrome');

    voz.soportado.mockReturnValue(true);
    voz.solicitarMicrofono.mockRejectedValueOnce(new ErrorReconocimiento('PERMISO_DENEGADO'));
    await facade.iniciar();
    expect(facade.error()).toContain('permiso');
    expect(facade.estado()).toBe('INACTIVO');

    voz.solicitarMicrofono.mockRejectedValueOnce('raro');
    await facade.iniciar();
    expect(facade.error()).toContain('problema con el micrófono');

    facade.alternar();
    await Promise.resolve();
    await Promise.resolve();
    expect(facade.escuchando()).toBe(true);
    await facade.iniciar(); // ya escuchando: no hace nada
    expect(voz.iniciar).toHaveBeenCalledTimes(1);
    eventos?.alError('SIN_CONEXION');
    expect(facade.error()).toContain('internet');
    expect(facade.escuchando()).toBe(false);
  });

  it('informa si no se pudo guardar el resultado', async () => {
    vi.spyOn(TestBed.inject(MockBackendService), 'registrarLecturaOral').mockImplementation(() => {
      throw new Error('Servidor caído');
    });
    await facade.iniciar();
    eventos?.alResultado('el pequeño colibrí', '');
    facade.detener();
    expect(facade.error()).toContain('Servidor caído');
    expect(facade.guardando()).toBe(false);
  });
});
