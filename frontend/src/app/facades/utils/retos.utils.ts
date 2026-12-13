import { Lectura } from '../../services/models/dominio.model';
import { Resultado } from '../../services/models/evaluacion.model';

export interface Reto {
  codigo: string;
  titulo: string;
  descripcion: string;
  avance: number;
  meta: number;
  completado: boolean;
  lecturaSugeridaId: number | null;
}

function crearReto(
  base: Pick<Reto, 'codigo' | 'titulo' | 'descripcion' | 'meta'>,
  avance: number,
  sugerida: Lectura | undefined,
): Reto {
  const acotado = Math.min(avance, base.meta);
  return {
    ...base,
    avance: acotado,
    completado: acotado >= base.meta,
    lecturaSugeridaId: sugerida?.id ?? null,
  };
}

/** Calcula los retos del estudiante a partir de su historial y del catálogo de su grado. */
export function calcularRetos(historial: readonly Resultado[], catalogo: readonly Lectura[]): Reto[] {
  const leidas = new Set(historial.map((r) => r.lecturaId));
  const pendientes = catalogo.filter((l) => !leidas.has(l.id));
  const areas = new Set(
    catalogo.filter((l) => leidas.has(l.id)).map((l) => l.area),
  );
  const avanzadas = catalogo.filter((l) => l.dificultad === 'AVANZADA' && leidas.has(l.id));

  return [
    crearReto(
      { codigo: 'RACHA', titulo: 'Racha lectora', descripcion: 'Completa 5 lecturas.', meta: 5 },
      historial.length,
      pendientes[0],
    ),
    crearReto(
      { codigo: 'EXCELENCIA', titulo: 'Mente brillante', descripcion: 'Obtén 18 o más en 3 lecturas.', meta: 3 },
      historial.filter((r) => r.nota >= 18).length,
      pendientes[0],
    ),
    crearReto(
      { codigo: 'EXPLORADOR', titulo: 'Explorador de áreas', descripcion: 'Lee textos de 3 áreas distintas.', meta: 3 },
      areas.size,
      pendientes.find((l) => !areas.has(l.area)),
    ),
    crearReto(
      { codigo: 'DESAFIO', titulo: 'Desafío avanzado', descripcion: 'Completa una lectura de dificultad avanzada.', meta: 1 },
      avanzadas.length,
      pendientes.find((l) => l.dificultad === 'AVANZADA'),
    ),
  ];
}
