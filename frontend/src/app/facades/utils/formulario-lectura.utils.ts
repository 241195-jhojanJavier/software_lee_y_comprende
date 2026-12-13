import { AbstractControl, FormArray, FormControl, FormGroup, ValidationErrors } from '@angular/forms';
import { Pregunta, TipoPregunta } from '../../services/models/dominio.model';

export const OPCIONES_POR_PREGUNTA = 4;
export const MINIMO_OPCIONES = 2;

export type PreguntaForm = FormGroup<{
  id: FormControl<number>;
  tipo: FormControl<TipoPregunta>;
  enunciado: FormControl<string>;
  opciones: FormArray<FormControl<string>>;
  respuestaCorrecta: FormControl<number>;
}>;

/** Una pregunta objetiva necesita al menos 2 opciones y una respuesta correcta no vacía. */
export function validarPregunta(control: AbstractControl): ValidationErrors | null {
  const { tipo, opciones = [], respuestaCorrecta = 0 } = control.getRawValue() as {
    tipo: TipoPregunta;
    opciones?: string[];
    respuestaCorrecta?: number;
  };
  if (tipo === 'CRITICA') {
    return null;
  }
  const llenas = opciones.filter((o) => o.trim().length > 0).length;
  const correctaLlena = (opciones[respuestaCorrecta] ?? '').trim().length > 0;
  return llenas >= MINIMO_OPCIONES && correctaLlena ? null : { opcionesIncompletas: true };
}

/** Elimina opciones vacías y reajusta el índice de la respuesta correcta. */
export function aPregunta(valor: ReturnType<PreguntaForm['getRawValue']>): Pregunta {
  if (valor.tipo === 'CRITICA') {
    return { ...valor, enunciado: valor.enunciado.trim(), opciones: [], respuestaCorrecta: null };
  }
  const indexadas = valor.opciones
    .map((texto, indice) => ({ texto: texto.trim(), indice }))
    .filter((o) => o.texto.length > 0);
  return {
    id: valor.id,
    tipo: valor.tipo,
    enunciado: valor.enunciado.trim(),
    opciones: indexadas.map((o) => o.texto),
    respuestaCorrecta: indexadas.findIndex((o) => o.indice === valor.respuestaCorrecta),
  };
}

export function completarOpciones(opciones: readonly string[]): string[] {
  return Array.from({ length: OPCIONES_POR_PREGUNTA }, (_, i) => opciones[i] ?? '');
}
