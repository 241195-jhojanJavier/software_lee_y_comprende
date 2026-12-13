import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { SesionService } from '../services/core/sesion.service';
import {
  ErrorReconocimiento,
  MENSAJE_ERROR_VOZ,
  ReconocimientoVozService,
  SesionVoz,
} from '../services/core/reconocimiento-voz.service';
import { LecturaOralService } from '../services/lectura-oral.service';
import { Lectura } from '../services/models/dominio.model';
import { ResultadoLecturaOral } from '../services/models/evaluacion.model';
import {
  ETIQUETA_FLUIDEZ,
  EstadoPalabra,
  SegmentoTexto,
  alinear,
  nivelFluidez,
  palabras,
  palabrasPorMinuto,
  resumir,
  segmentar,
} from './utils/lectura-oral.utils';
import { mensajeDeError } from './utils/reglas.utils';

export type EstadoGrabacion = 'INACTIVO' | 'SOLICITANDO' | 'ESCUCHANDO' | 'FINALIZADO';

export const ETIQUETA_PALABRA: Readonly<Record<EstadoPalabra, string>> = {
  PENDIENTE: 'Por leer',
  CORRECTA: 'Bien leída',
  APROXIMADA: 'Mal vocalizada',
  OMITIDA: 'Faltante',
};

/** Lectura en voz alta: escucha al estudiante y compara cada palabra con el texto. */
@Injectable()
export class LecturaOralFacade {
  private readonly voz = inject(ReconocimientoVozService);
  private readonly servicio = inject(LecturaOralService);
  private readonly sesion = inject(SesionService);

  readonly etiquetaPalabra = ETIQUETA_PALABRA;
  readonly etiquetaFluidez = ETIQUETA_FLUIDEZ;

  readonly lectura = signal<Lectura | null>(null);
  readonly estado = signal<EstadoGrabacion>('INACTIVO');
  readonly error = signal<string | null>(null);
  /** Texto reconocido y confirmado por el navegador. */
  readonly confirmado = signal('');
  /** Texto reconocido que aún puede cambiar. */
  readonly provisional = signal('');
  readonly duracionSegundos = signal(0);
  readonly guardado = signal<ResultadoLecturaOral | null>(null);
  readonly guardando = signal(false);

  private sesionVoz: SesionVoz | null = null;
  private inicio = 0;

  readonly escuchando = computed(() => this.estado() === 'ESCUCHANDO');
  readonly activa = computed(() => this.estado() !== 'INACTIVO');
  readonly segmentos = computed<SegmentoTexto[]>(() => segmentar(this.lectura()?.texto ?? ''));
  private readonly referencia = computed(() =>
    this.segmentos()
      .filter((s) => s.indice !== null)
      .flatMap((s) => palabras(s.texto)),
  );
  readonly reconocidas = computed(() => palabras(`${this.confirmado()} ${this.provisional()}`));

  /** Estado de cada palabra del texto, recalculado en tiempo real mientras se lee. */
  readonly estados = computed<EstadoPalabra[]>(() =>
    alinear(this.referencia(), this.reconocidas(), this.estado() === 'FINALIZADO'),
  );
  readonly resumen = computed(() => resumir(this.estados()));
  readonly avance = computed(() => {
    const total = this.estados().length;
    const leidas = this.estados().filter((e) => e !== 'PENDIENTE').length;
    return total ? Math.round((leidas / total) * 100) : 0;
  });
  readonly ppm = computed(() => palabrasPorMinuto(this.resumen(), this.duracionSegundos()));
  readonly fluidez = computed(() => nivelFluidez(this.resumen().precision));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.sesionVoz?.detener());
  }

  configurar(lectura: Lectura): void {
    this.lectura.set(lectura);
    this.reiniciar();
  }

  estadoDe(segmento: SegmentoTexto): EstadoPalabra | null {
    return segmento.indice === null ? null : (this.estados()[segmento.indice] ?? null);
  }

  async iniciar(): Promise<void> {
    if (this.estado() === 'SOLICITANDO' || this.escuchando()) {
      return;
    }
    this.reiniciar();
    if (!this.voz.soportado()) {
      this.error.set(MENSAJE_ERROR_VOZ.SIN_SOPORTE);
      return;
    }
    this.estado.set('SOLICITANDO');
    try {
      await this.voz.solicitarMicrofono();
      this.sesionVoz = this.voz.iniciar({
        alResultado: (confirmado, provisional) => {
          this.confirmado.set(confirmado);
          this.provisional.set(provisional);
        },
        alError: (codigo) => this.fallar(MENSAJE_ERROR_VOZ[codigo]),
      });
      this.inicio = Date.now();
      this.estado.set('ESCUCHANDO');
    } catch (e: unknown) {
      this.fallar(e instanceof ErrorReconocimiento ? e.message : MENSAJE_ERROR_VOZ.DESCONOCIDO);
    }
  }

  detener(): void {
    if (!this.escuchando()) {
      return;
    }
    this.sesionVoz?.detener();
    this.sesionVoz = null;
    this.duracionSegundos.set(Math.max(1, Math.round((Date.now() - this.inicio) / 1000)));
    // Lo provisional al detener se toma como definitivo.
    this.confirmado.set(`${this.confirmado()} ${this.provisional()}`.trim());
    this.provisional.set('');
    this.estado.set('FINALIZADO');

    if (this.reconocidas().length === 0) {
      this.error.set('No se escuchó ninguna palabra. Acércate al micrófono, lee en voz alta y vuelve a intentarlo.');
      return;
    }
    this.guardar();
  }

  alternar(): void {
    if (this.escuchando()) {
      this.detener();
    } else {
      void this.iniciar();
    }
  }

  reiniciar(): void {
    this.sesionVoz?.detener();
    this.sesionVoz = null;
    this.estado.set('INACTIVO');
    this.error.set(null);
    this.confirmado.set('');
    this.provisional.set('');
    this.duracionSegundos.set(0);
    this.guardado.set(null);
    this.guardando.set(false);
  }

  private guardar(): void {
    const lectura = this.lectura();
    if (!lectura) {
      return;
    }
    const r = this.resumen();
    this.guardando.set(true);
    this.servicio
      .registrar({
        lecturaId: lectura.id,
        estudianteId: this.sesion.sesion()?.usuarioId ?? 0,
        palabrasTotal: r.palabrasTotal,
        correctas: r.correctas,
        aproximadas: r.aproximadas,
        omitidas: r.omitidas,
        duracionSegundos: this.duracionSegundos(),
      })
      .subscribe({
        next: (resultado) => {
          this.guardado.set(resultado);
          this.guardando.set(false);
        },
        error: (e: unknown) => {
          this.guardando.set(false);
          this.error.set(`Tu lectura se evaluó, pero no se pudo guardar: ${mensajeDeError(e)}`);
        },
      });
  }

  private fallar(mensaje: string): void {
    this.sesionVoz?.detener();
    this.sesionVoz = null;
    this.estado.set('INACTIVO');
    this.error.set(mensaje);
  }
}
