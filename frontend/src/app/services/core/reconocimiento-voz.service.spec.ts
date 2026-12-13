import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ErrorReconocimiento,
  EventoResultadoNativo,
  FABRICA_RECONOCEDOR,
  ReconocedorNativo,
  ReconocimientoVozService,
} from './reconocimiento-voz.service';

export class ReconocedorFalso implements ReconocedorNativo {
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: ((evento: EventoResultadoNativo) => void) | null = null;
  onerror: ((evento: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();

  /** Simula lo que dice el estudiante: [texto, esFinal][] */
  decir(...resultados: [string, boolean][]): void {
    const results = resultados.map(([texto, isFinal]) => Object.assign([{ transcript: texto }], { isFinal }));
    this.onresult?.({ resultIndex: 0, results });
  }
}

describe('ReconocimientoVozService', () => {
  let reconocedor: ReconocedorFalso | null;
  let getUserMedia: ReturnType<typeof vi.fn>;

  function configurar(): ReconocimientoVozService {
    TestBed.configureTestingModule({
      providers: [{ provide: FABRICA_RECONOCEDOR, useValue: () => reconocedor }],
    });
    const navegador = TestBed.inject(DOCUMENT).defaultView?.navigator as Navigator;
    Object.defineProperty(navegador, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    return TestBed.inject(ReconocimientoVozService);
  }

  beforeEach(() => {
    reconocedor = new ReconocedorFalso();
    const pista = { stop: vi.fn() };
    getUserMedia = vi.fn().mockResolvedValue({ getTracks: () => [pista] });
  });

  it('detecta soporte y pide permiso del micrófono liberándolo enseguida', async () => {
    const servicio = configurar();
    expect(servicio.soportado()).toBe(true);
    await servicio.solicitarMicrofono();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
  });

  it('traduce los errores de permiso y de micrófono', async () => {
    const servicio = configurar();
    for (const [nombre, codigo] of [
      ['NotAllowedError', 'PERMISO_DENEGADO'],
      ['NotFoundError', 'SIN_MICROFONO'],
      ['OtroError', 'DESCONOCIDO'],
    ]) {
      getUserMedia.mockRejectedValueOnce(Object.assign(new Error('x'), { name: nombre }));
      await expect(servicio.solicitarMicrofono()).rejects.toMatchObject({ codigo });
    }
  });

  it('informa navegador sin soporte', async () => {
    reconocedor = null;
    const servicio = configurar();
    expect(servicio.soportado()).toBe(false);
    expect(() => servicio.iniciar({ alResultado: vi.fn(), alError: vi.fn() })).toThrow(ErrorReconocimiento);
    Object.defineProperty(TestBed.inject(DOCUMENT).defaultView?.navigator as Navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });
    await expect(servicio.solicitarMicrofono()).rejects.toMatchObject({ codigo: 'SIN_SOPORTE' });
  });

  it('escucha en español, acumula resultados y se reanuda tras silencios', () => {
    const servicio = configurar();
    const alResultado = vi.fn();
    const alError = vi.fn();
    const sesion = servicio.iniciar({ alResultado, alError });
    const r = reconocedor as ReconocedorFalso;
    expect(r.lang).toBe('es-PE');
    expect(r.continuous).toBe(true);
    expect(r.start).toHaveBeenCalledTimes(1);

    r.decir(['un día', true], ['se des', false]);
    expect(alResultado).toHaveBeenLastCalledWith('un día', 'se des');

    r.onend?.(); // el navegador cortó por silencio
    expect(r.start).toHaveBeenCalledTimes(2);
    r.decir(['se desató', true]);
    expect(alResultado).toHaveBeenLastCalledWith('un día se desató', '');

    r.onerror?.({ error: 'no-speech' });
    expect(alError).not.toHaveBeenCalled();

    sesion.detener();
    expect(r.stop).toHaveBeenCalled();
    r.onend?.();
    expect(r.start).toHaveBeenCalledTimes(2);
  });

  it('reporta errores del reconocedor', () => {
    const servicio = configurar();
    const alError = vi.fn();
    servicio.iniciar({ alResultado: vi.fn(), alError });
    const r = reconocedor as ReconocedorFalso;
    r.onerror?.({ error: 'not-allowed' });
    expect(alError).toHaveBeenCalledWith('PERMISO_DENEGADO');
    r.onerror?.({ error: 'network' });
    expect(alError).toHaveBeenCalledWith('SIN_CONEXION');
    r.onerror?.({ error: 'audio-capture' });
    expect(alError).toHaveBeenCalledWith('SIN_MICROFONO');
    r.onerror?.({ error: 'raro' });
    expect(alError).toHaveBeenCalledWith('DESCONOCIDO');
  });

  it('avisa si no puede reanudar la escucha', () => {
    const servicio = configurar();
    const alError = vi.fn();
    servicio.iniciar({ alResultado: vi.fn(), alError });
    const r = reconocedor as ReconocedorFalso;
    r.start.mockImplementation(() => {
      throw new Error('ya iniciado');
    });
    r.onend?.();
    expect(alError).toHaveBeenCalledWith('DESCONOCIDO');
  });
});
