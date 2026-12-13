import { Injectable, computed, inject, signal } from '@angular/core';
import { FormControl, NonNullableFormBuilder, Validators } from '@angular/forms';
import { NavegadorService } from '../services/core/navegador.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { LecturaService } from '../services/lectura.service';
import {
  AREAS,
  Area,
  DIFICULTADES,
  Dificultad,
  ETIQUETA_DIFICULTAD,
  ETIQUETA_TIPO,
  GRADOS,
  Grado,
  Lectura,
  LecturaGuardar,
  Pregunta,
  TIPOS_PREGUNTA,
  TipoPregunta,
} from '../services/models/dominio.model';
import {
  PreguntaForm,
  aPregunta,
  completarOpciones,
  validarPregunta,
} from './utils/formulario-lectura.utils';
import {
  EXTENSIONES_IMPORTABLES,
  PLANTILLA_IMPORTACION,
  ResultadoImportacion,
  TAMANO_MAXIMO_IMPORTACION,
  extensionPermitida,
  interpretarLectura,
} from './utils/importar-lectura.utils';
import { mensajeDeError } from './utils/reglas.utils';

export interface EstadoImportacion {
  origen: string;
  preguntas: number;
  avisos: string[];
}

const PREGUNTA_VACIA: Pregunta = {
  id: 0,
  tipo: 'LITERAL',
  enunciado: '',
  opciones: [],
  respuestaCorrecta: 0,
};

@Injectable()
export class LecturasCrudFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly lecturaService = inject(LecturaService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly navegador = inject(NavegadorService);

  readonly grados = GRADOS;
  readonly areas = AREAS;
  readonly dificultades = DIFICULTADES;
  readonly tipos = TIPOS_PREGUNTA;
  readonly etiquetaTipo = ETIQUETA_TIPO;
  readonly etiquetaDificultad = ETIQUETA_DIFICULTAD;

  readonly lecturas = signal<Lectura[]>([]);
  readonly filtroGrado = signal<Grado | 0>(0);
  readonly editandoId = signal<number | null>(null);
  readonly formularioVisible = signal(false);
  readonly guardando = signal(false);

  // ---------- Importación ----------
  readonly extensionesImportables = EXTENSIONES_IMPORTABLES.join(',');
  readonly importacionAbierta = signal(false);
  readonly importacion = signal<EstadoImportacion | null>(null);
  readonly errorImportacion = signal<string | null>(null);
  readonly textoPegado = new FormControl('', { nonNullable: true });

  readonly lecturasFiltradas = computed(() => {
    const grado = this.filtroGrado();
    return this.lecturas().filter((l) => grado === 0 || l.grado === grado);
  });

  readonly form = this.fb.group({
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    area: ['Comunicación' as Area],
    dificultad: ['BASICA' as Dificultad],
    grado: [1 as Grado],
    texto: ['', [Validators.required, Validators.minLength(50)]],
    preguntas: this.fb.array<PreguntaForm>([], Validators.minLength(1)),
  });

  get preguntas() {
    return this.form.controls.preguntas;
  }

  /** El filtro de grado se envía al backend, que lo aplica como predicado de Criteria JPA. */
  cargar(): void {
    this.lecturaService.listar({ grado: this.filtroGrado() || undefined }).subscribe({
      next: (lista) => this.lecturas.set(lista),
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  filtrarPorGrado(grado: Grado | 0): void {
    this.filtroGrado.set(grado);
    this.cargar();
  }

  nuevo(): void {
    this.reiniciarImportacion();
    this.form.reset();
    this.preguntas.clear();
    this.agregarPregunta('LITERAL');
    this.editandoId.set(null);
    this.formularioVisible.set(true);
  }

  editar(lectura: Lectura): void {
    this.reiniciarImportacion();
    this.form.reset({
      titulo: lectura.titulo,
      area: lectura.area,
      dificultad: lectura.dificultad,
      grado: lectura.grado,
      texto: lectura.texto,
    });
    this.preguntas.clear();
    lectura.preguntas.forEach((p) => this.preguntas.push(this.crearPregunta(p)));
    this.editandoId.set(lectura.id);
    this.formularioVisible.set(true);
  }

  cancelar(): void {
    this.formularioVisible.set(false);
    this.editandoId.set(null);
  }

  agregarPregunta(tipo: TipoPregunta): void {
    this.preguntas.push(this.crearPregunta({ ...PREGUNTA_VACIA, tipo }));
  }

  quitarPregunta(indice: number): void {
    this.preguntas.removeAt(indice);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificaciones.error('Revisa los campos marcados en el formulario.');
      return;
    }
    const id = this.editandoId();
    const datos = this.aLectura();
    const peticion = id === null ? this.lecturaService.crear(datos) : this.lecturaService.actualizar(id, datos);
    this.guardando.set(true);
    peticion.subscribe({
      next: () => this.alGuardar(id === null ? 'Lectura creada correctamente.' : 'Lectura actualizada.'),
      error: (e: unknown) => {
        this.guardando.set(false);
        this.notificaciones.error(mensajeDeError(e));
      },
    });
  }

  // ---------- Importar lectura ----------
  alternarImportacion(): void {
    this.importacionAbierta.update((v) => !v);
  }

  async importarArchivo(archivo: File | null | undefined): Promise<void> {
    if (!archivo) {
      return;
    }
    if (!extensionPermitida(archivo.name)) {
      this.fallarImportacion(`Formato no admitido. Usa un archivo ${EXTENSIONES_IMPORTABLES.join(', ')}.`);
      return;
    }
    if (archivo.size > TAMANO_MAXIMO_IMPORTACION) {
      this.fallarImportacion('El archivo supera 1 MB.');
      return;
    }
    try {
      this.aplicarImportacion(interpretarLectura(await archivo.text(), archivo.name), archivo.name);
    } catch (e: unknown) {
      this.fallarImportacion(mensajeDeError(e));
    }
  }

  importarTextoPegado(): void {
    try {
      this.aplicarImportacion(interpretarLectura(this.textoPegado.value), 'texto pegado');
      this.textoPegado.setValue('');
    } catch (e: unknown) {
      this.fallarImportacion(mensajeDeError(e));
    }
  }

  descargarPlantilla(): void {
    this.navegador.descargar('plantilla-lectura.txt', PLANTILLA_IMPORTACION);
  }

  private aplicarImportacion({ lectura, avisos }: ResultadoImportacion, origen: string): void {
    const actual = this.form.getRawValue();
    this.form.patchValue({
      titulo: lectura.titulo?.slice(0, 120) || actual.titulo,
      area: lectura.area ?? actual.area,
      dificultad: lectura.dificultad ?? actual.dificultad,
      grado: lectura.grado ?? actual.grado,
      texto: lectura.texto || actual.texto,
    });
    if (lectura.preguntas.length > 0) {
      this.preguntas.clear();
      lectura.preguntas.forEach((p) => this.preguntas.push(this.crearPregunta(p)));
    }
    this.form.markAllAsTouched();
    this.errorImportacion.set(null);
    this.importacion.set({ origen, preguntas: lectura.preguntas.length, avisos });
    this.importacionAbierta.set(false);
    this.notificaciones.exito('Lectura importada: revisa los datos y guarda.');
  }

  private fallarImportacion(mensaje: string): void {
    this.importacion.set(null);
    this.errorImportacion.set(mensaje);
  }

  private reiniciarImportacion(): void {
    this.importacionAbierta.set(false);
    this.importacion.set(null);
    this.errorImportacion.set(null);
    this.textoPegado.setValue('');
  }

  eliminar(lectura: Lectura): void {
    if (!this.navegador.confirmar(`¿Eliminar la lectura «${lectura.titulo}»?`)) {
      return;
    }
    this.lecturaService.eliminar(lectura.id).subscribe({
      next: () => {
        this.notificaciones.exito('Lectura eliminada.');
        this.cargar();
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  private alGuardar(mensaje: string): void {
    this.guardando.set(false);
    this.notificaciones.exito(mensaje);
    this.cancelar();
    this.cargar();
  }

  private aLectura(): LecturaGuardar {
    const valor = this.form.getRawValue();
    return {
      titulo: valor.titulo.trim(),
      area: valor.area,
      dificultad: valor.dificultad,
      grado: valor.grado,
      texto: valor.texto.trim(),
      preguntas: valor.preguntas.map(aPregunta),
    };
  }

  private crearPregunta(p: Pregunta): PreguntaForm {
    return this.fb.group(
      {
        id: [p.id],
        tipo: [p.tipo],
        enunciado: [p.enunciado, [Validators.required, Validators.minLength(5)]],
        opciones: this.fb.array(completarOpciones(p.opciones)),
        respuestaCorrecta: [p.respuestaCorrecta ?? 0],
      },
      { validators: validarPregunta },
    );
  }
}
