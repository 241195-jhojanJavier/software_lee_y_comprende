import { DOCUMENT, Injectable, InjectionToken, inject } from '@angular/core';

// Tipos mínimos de la Web Speech API (no todos los navegadores la incluyen en lib.dom).
interface AlternativaNativa {
  transcript: string;
}
interface ResultadoNativo {
  readonly isFinal: boolean;
  readonly length: number;
  [indice: number]: AlternativaNativa;
}
export interface EventoResultadoNativo {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [indice: number]: ResultadoNativo };
}
export interface ReconocedorNativo {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((evento: EventoResultadoNativo) => void) | null;
  onerror: ((evento: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type ConstructorReconocedor = new () => ReconocedorNativo;

/** Crea el reconocedor del navegador, o null si no hay soporte. */
export const FABRICA_RECONOCEDOR = new InjectionToken<() => ReconocedorNativo | null>('FABRICA_RECONOCEDOR', {
  providedIn: 'root',
  factory: () => {
    const ventana = inject(DOCUMENT).defaultView as
      | (Window & { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor })
      | null;
    const Constructor = ventana?.SpeechRecognition ?? ventana?.webkitSpeechRecognition;
    return () => (Constructor ? new Constructor() : null);
  },
});

export type ErrorVoz = 'SIN_SOPORTE' | 'PERMISO_DENEGADO' | 'SIN_MICROFONO' | 'SIN_CONEXION' | 'INSEGURO' | 'DESCONOCIDO';

export const MENSAJE_ERROR_VOZ: Readonly<Record<ErrorVoz, string>> = {
  SIN_SOPORTE:
    'Tu navegador no puede reconocer la voz. Abre la lectura en Google Chrome o Microsoft Edge para usar el micrófono.',
  PERMISO_DENEGADO:
    'No diste permiso para usar el micrófono. Haz clic en el candado junto a la dirección de la página, permite el micrófono y vuelve a intentarlo.',
  SIN_MICROFONO: 'No se encontró ningún micrófono. Conecta uno y vuelve a intentarlo.',
  SIN_CONEXION: 'El reconocimiento de voz necesita conexión a internet. Revisa tu conexión y vuelve a intentarlo.',
  INSEGURO: 'El micrófono solo funciona en páginas seguras (https o localhost).',
  DESCONOCIDO: 'Ocurrió un problema con el micrófono. Vuelve a intentarlo.',
};

export class ErrorReconocimiento extends Error {
  constructor(readonly codigo: ErrorVoz) {
    super(MENSAJE_ERROR_VOZ[codigo]);
  }
}

export interface EventosVoz {
  /** Texto confirmado acumulado y el texto provisional que aún puede cambiar. */
  alResultado(confirmado: string, provisional: string): void;
  alError(codigo: ErrorVoz): void;
}

export interface SesionVoz {
  detener(): void;
}

function unir(...partes: string[]): string {
  return partes
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ');
}

function codigoDeError(error: string): ErrorVoz | null {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'PERMISO_DENEGADO';
    case 'audio-capture':
      return 'SIN_MICROFONO';
    case 'network':
      return 'SIN_CONEXION';
    case 'no-speech':
    case 'aborted':
      return null; // silencios o cortes normales: se reanuda solo
    default:
      return 'DESCONOCIDO';
  }
}

/** Escucha al estudiante con la Web Speech API del navegador (español de Perú). */
@Injectable({ providedIn: 'root' })
export class ReconocimientoVozService {
  private readonly ventana = inject(DOCUMENT).defaultView;
  private readonly fabrica = inject(FABRICA_RECONOCEDOR);

  soportado(): boolean {
    const reconocedor = this.fabrica();
    reconocedor?.abort();
    return reconocedor !== null;
  }

  /**
   * Pide permiso de micrófono de forma explícita (el navegador muestra su diálogo) y
   * libera el micrófono enseguida: el reconocedor lo abrirá por su cuenta.
   */
  async solicitarMicrofono(): Promise<void> {
    if (this.ventana && this.ventana.isSecureContext === false) {
      throw new ErrorReconocimiento('INSEGURO');
    }
    const dispositivos = this.ventana?.navigator?.mediaDevices;
    if (!dispositivos?.getUserMedia) {
      throw new ErrorReconocimiento('SIN_SOPORTE');
    }
    try {
      const flujo = await dispositivos.getUserMedia({ audio: true });
      flujo.getTracks().forEach((pista) => pista.stop());
    } catch (e: unknown) {
      const nombre = (e as { name?: string } | null)?.name;
      if (nombre === 'NotAllowedError' || nombre === 'SecurityError') {
        throw new ErrorReconocimiento('PERMISO_DENEGADO');
      }
      if (nombre === 'NotFoundError' || nombre === 'OverconstrainedError') {
        throw new ErrorReconocimiento('SIN_MICROFONO');
      }
      throw new ErrorReconocimiento('DESCONOCIDO');
    }
  }

  iniciar(eventos: EventosVoz): SesionVoz {
    const reconocedor = this.fabrica();
    if (!reconocedor) {
      throw new ErrorReconocimiento('SIN_SOPORTE');
    }
    let activo = true;
    let confirmadoPrevio = ''; // de sesiones anteriores (el navegador corta tras silencios)
    let confirmadoActual = '';

    reconocedor.lang = 'es-PE';
    reconocedor.continuous = true;
    reconocedor.interimResults = true;
    reconocedor.maxAlternatives = 1;

    reconocedor.onresult = (evento) => {
      let confirmado = '';
      let provisional = '';
      for (let i = 0; i < evento.results.length; i++) {
        const resultado = evento.results[i];
        const texto = resultado[0]?.transcript ?? '';
        if (resultado.isFinal) {
          confirmado += ` ${texto}`;
        } else {
          provisional += ` ${texto}`;
        }
      }
      confirmadoActual = confirmado.trim();
      eventos.alResultado(unir(confirmadoPrevio, confirmadoActual), provisional.trim());
    };

    reconocedor.onerror = (evento) => {
      const codigo = codigoDeError(evento.error);
      if (codigo) {
        activo = false;
        eventos.alError(codigo);
      }
    };

    // Chrome detiene el reconocimiento tras unos segundos de silencio: se reanuda solo.
    reconocedor.onend = () => {
      if (!activo) {
        return;
      }
      confirmadoPrevio = unir(confirmadoPrevio, confirmadoActual);
      confirmadoActual = '';
      try {
        reconocedor.start();
      } catch {
        activo = false;
        eventos.alError('DESCONOCIDO');
      }
    };

    reconocedor.start();
    return {
      detener: () => {
        activo = false;
        reconocedor.stop();
      },
    };
  }
}
