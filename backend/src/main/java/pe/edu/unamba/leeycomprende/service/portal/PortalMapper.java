package pe.edu.unamba.leeycomprende.service.portal;

import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.Insignia;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.Pregunta;
import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.exception.ReglaNegocioException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Map;

/** Traduce entidades JPA al contrato del frontend y concentra las reglas de calificación. */
final class PortalMapper {

    static final int PUNTOS_POR_NOTA = 5;
    static final int BONO_NOTA_PERFECTA = 20;
    private static final double UMBRAL_LOGRO = 0.75;
    private static final int MIN_OPCIONES = 2;
    private static final int MAX_OPCIONES = 4;

    private static final Map<String, String> ICONOS = Map.of(
            "PRIMERA_LECTURA", "📖",
            "NOTA_PERFECTA", "🏆",
            "LECTOR_CONSTANTE", "🔥",
            "MENTE_CRITICA", "💡",
            "PENSADOR_CRITICO", "💡");

    private static final Map<NivelComprension, String[]> MENSAJES = Map.of(
            NivelComprension.LITERAL, new String[]{
                    "Nivel literal: ¡muy bien! Identificas con precisión la información explícita del texto.",
                    "Nivel literal: relee el texto y subraya datos clave como personajes, lugares, fechas y cifras."},
            NivelComprension.INFERENCIAL, new String[]{
                    "Nivel inferencial: ¡excelente! Deduces ideas que no están escritas directamente.",
                    "Nivel inferencial: practica preguntándote «¿por qué ocurrió?» y «¿qué quiso decir el autor?»."},
            NivelComprension.CRITICA, new String[]{
                    "Nivel crítico: argumentas tu opinión con buenas razones. ¡Sigue así!",
                    "Nivel crítico: fundamenta tu opinión con ejemplos del texto y de tu vida diaria."});

    private PortalMapper() {
    }

    // ---------- Usuarios ----------
    static String nombreCompleto(Usuario usuario) {
        String apellidos = usuario.getApellidos() == null ? "" : usuario.getApellidos();
        return (usuario.getNombres() + " " + apellidos).trim();
    }

    static Integer grado(Byte grado) {
        return grado == null ? null : grado.intValue();
    }

    static PortalDto.Insignia insignia(Insignia insignia) {
        return new PortalDto.Insignia(insignia.getCodigo(), insignia.getNombre(), insignia.getDescripcion(),
                ICONOS.getOrDefault(insignia.getCodigo(), "🏅"));
    }

    // ---------- Lecturas ----------
    static String dificultadFront(Dificultad dificultad) {
        return switch (dificultad) {
            case BAJA -> "BASICA";
            case MEDIA -> "INTERMEDIA";
            case ALTA -> "AVANZADA";
        };
    }

    static Dificultad dificultadBd(String dificultad) {
        return switch (dificultad) {
            case "BASICA" -> Dificultad.BAJA;
            case "INTERMEDIA" -> Dificultad.MEDIA;
            case "AVANZADA" -> Dificultad.ALTA;
            default -> throw new ReglaNegocioException("Dificultad no válida: " + dificultad);
        };
    }

    static NivelComprension nivel(String tipo) {
        try {
            return NivelComprension.valueOf(tipo);
        } catch (IllegalArgumentException exception) {
            throw new ReglaNegocioException("Tipo de pregunta no válido: " + tipo);
        }
    }

    static PortalDto.Lectura lectura(Lectura lectura, List<Pregunta> preguntas, boolean incluirRespuestas) {
        return new PortalDto.Lectura(lectura.getId(), lectura.getTitulo(), lectura.getAreaTematica(),
                dificultadFront(lectura.getDificultad()), grado(lectura.getGrado()), lectura.getContenido(),
                preguntas.stream().map(p -> pregunta(p, incluirRespuestas)).toList());
    }

    static PortalDto.Pregunta pregunta(Pregunta pregunta, boolean incluirRespuesta) {
        if (pregunta.getTipoPregunta() == TipoPregunta.ABIERTA) {
            return new PortalDto.Pregunta(pregunta.getId(), pregunta.getNivelComprension().name(),
                    pregunta.getEnunciado(), List.of(), null);
        }
        List<String> opciones = new ArrayList<>(Arrays.asList(
                pregunta.getOpcionA(), pregunta.getOpcionB(), pregunta.getOpcionC(), pregunta.getOpcionD()));
        // El frontend compacta las opciones; las vacías solo pueden quedar al final.
        while (!opciones.isEmpty() && (opciones.get(opciones.size() - 1) == null
                || opciones.get(opciones.size() - 1).isBlank())) {
            opciones.remove(opciones.size() - 1);
        }
        Integer correcta = incluirRespuesta && pregunta.getRespuestaCorrecta() != null
                ? pregunta.getRespuestaCorrecta().charAt(0) - 'A' : null;
        return new PortalDto.Pregunta(pregunta.getId(), pregunta.getNivelComprension().name(),
                pregunta.getEnunciado(), opciones, correcta);
    }

    /** Copia los datos de la pregunta del frontend sobre la entidad, respetando las restricciones de la BD. */
    static void aplicarPregunta(PortalDto.Pregunta dto, Pregunta pregunta) {
        NivelComprension nivel = nivel(dto.tipo());
        pregunta.setEnunciado(dto.enunciado().trim());
        pregunta.setNivelComprension(nivel);
        if (pregunta.getPuntaje() == null) {
            pregunta.setPuntaje(BigDecimal.ONE.setScale(2));
        }
        if (nivel == NivelComprension.CRITICA) {
            pregunta.setTipoPregunta(TipoPregunta.ABIERTA);
            pregunta.setOpcionA(null);
            pregunta.setOpcionB(null);
            pregunta.setOpcionC(null);
            pregunta.setOpcionD(null);
            pregunta.setRespuestaCorrecta(null);
            return;
        }
        List<String> opciones = dto.opciones() == null ? List.of() : dto.opciones().stream()
                .map(o -> o == null ? "" : o.trim()).toList();
        if (opciones.size() > MAX_OPCIONES) {
            throw new ReglaNegocioException("Una pregunta admite como máximo " + MAX_OPCIONES + " opciones");
        }
        if (opciones.stream().filter(o -> !o.isEmpty()).count() < MIN_OPCIONES) {
            throw new ReglaNegocioException("Una pregunta objetiva necesita al menos " + MIN_OPCIONES + " opciones");
        }
        Integer correcta = dto.respuestaCorrecta();
        if (correcta == null || correcta < 0 || correcta >= opciones.size() || opciones.get(correcta).isEmpty()) {
            throw new ReglaNegocioException("La pregunta «" + dto.enunciado() + "» necesita una respuesta correcta válida");
        }
        String[] completas = new String[MAX_OPCIONES];
        for (int i = 0; i < MAX_OPCIONES; i++) {
            String opcion = i < opciones.size() ? opciones.get(i) : "";
            if (opcion.length() > 255) {
                throw new ReglaNegocioException("Cada opción admite como máximo 255 caracteres");
            }
            completas[i] = opcion;
        }
        pregunta.setTipoPregunta(TipoPregunta.OBJETIVA);
        pregunta.setOpcionA(completas[0]);
        pregunta.setOpcionB(completas[1]);
        pregunta.setOpcionC(completas[2]);
        pregunta.setOpcionD(completas[3]);
        pregunta.setRespuestaCorrecta(String.valueOf((char) ('A' + correcta)));
    }

    // ---------- Evaluaciones ----------
    /** Fracción (0..1) del puntaje de la pregunta que obtuvo la respuesta. */
    static double fraccion(RespuestaDetalle respuesta) {
        BigDecimal puntaje = respuesta.getPregunta().getPuntaje();
        if (puntaje == null || puntaje.signum() <= 0) {
            return 0;
        }
        return respuesta.getPuntajeObtenido().divide(puntaje, 4, RoundingMode.HALF_UP).doubleValue();
    }

    static boolean pendiente(RespuestaDetalle respuesta) {
        return respuesta.getPregunta().getNivelComprension() == NivelComprension.CRITICA
                && respuesta.getEsCorrecta() == null;
    }

    static List<PortalDto.DesgloseNivel> desglose(Collection<RespuestaDetalle> respuestas, boolean incluirVacios) {
        List<PortalDto.DesgloseNivel> desglose = new ArrayList<>();
        for (NivelComprension nivel : NivelComprension.values()) {
            List<RespuestaDetalle> delNivel = respuestas.stream()
                    .filter(r -> r.getPregunta().getNivelComprension() == nivel).toList();
            double correctas = delNivel.stream().mapToDouble(PortalMapper::fraccion).sum();
            int pendientes = (int) delNivel.stream().filter(PortalMapper::pendiente).count();
            if (incluirVacios || !delNivel.isEmpty()) {
                desglose.add(new PortalDto.DesgloseNivel(nivel.name(), redondear(correctas, 2),
                        delNivel.size(), pendientes));
            }
        }
        return desglose;
    }

    static int calcularNota(List<PortalDto.DesgloseNivel> desglose) {
        int evaluadas = desglose.stream().mapToInt(d -> d.total() - d.pendientes()).sum();
        if (evaluadas == 0) {
            return 0;
        }
        double correctas = desglose.stream().mapToDouble(PortalDto.DesgloseNivel::correctas).sum();
        return (int) Math.round(20 * correctas / evaluadas);
    }

    static List<String> retroalimentar(List<PortalDto.DesgloseNivel> desglose, Collection<RespuestaDetalle> respuestas) {
        List<String> mensajes = new ArrayList<>();
        for (PortalDto.DesgloseNivel d : desglose) {
            if (d.pendientes() > 0) {
                mensajes.add("Nivel crítico: tu docente revisará tu respuesta y te dará una valoración.");
                continue;
            }
            boolean logro = d.total() > 0 && d.correctas() / d.total() >= UMBRAL_LOGRO;
            mensajes.add(MENSAJES.get(NivelComprension.valueOf(d.tipo()))[logro ? 0 : 1]);
        }
        respuestas.stream()
                .map(RespuestaDetalle::getComentarioDocente)
                .filter(c -> c != null && !c.isBlank())
                .forEach(c -> mensajes.add("Comentario del docente: " + c.trim()));
        return mensajes;
    }

    static int puntosPorNota(int nota) {
        return nota * PUNTOS_POR_NOTA + (nota == 20 ? BONO_NOTA_PERFECTA : 0);
    }

    static PortalDto.Resultado resultado(Evaluacion evaluacion, int puntosGanados, List<PortalDto.Insignia> nuevas) {
        List<PortalDto.DesgloseNivel> desglose = desglose(evaluacion.getRespuestas(), false);
        return new PortalDto.Resultado(evaluacion.getId(), evaluacion.getLectura().getId(),
                evaluacion.getLectura().getTitulo(), evaluacion.getEstudiante().getId(),
                evaluacion.getNotaVigesimal().setScale(0, RoundingMode.HALF_UP).intValue(), desglose,
                retroalimentar(desglose, evaluacion.getRespuestas()), puntosGanados, nuevas,
                evaluacion.getFechaEvaluacion());
    }

    static double redondear(double valor, int decimales) {
        return BigDecimal.valueOf(valor).setScale(decimales, RoundingMode.HALF_UP).doubleValue();
    }
}
