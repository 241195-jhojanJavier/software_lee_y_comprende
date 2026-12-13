package pe.edu.unamba.leeycomprende.dto.portal;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Contrato JSON que consume el frontend Angular (ver frontend/src/app/services/models).
 * Los nombres de campos deben coincidir exactamente con las interfaces TypeScript.
 */
public final class PortalDto {

    private PortalDto() {
    }

    // ---------- Autenticación ----------
    /** grado: obligatorio para docentes (debe ser el grado a su cargo); el superadministrador lo omite. */
    public record CredencialesDocente(@NotBlank String usuario, @NotBlank String contrasena,
                                      @Min(1) @Max(5) Integer grado) {
    }

    public record LoginEstudiante(@NotNull Long estudianteId, @NotBlank String contrasena) {
    }

    /** rol: 'ESTUDIANTE' | 'DOCENTE' | 'ADMINISTRADOR' (superadministrador). */
    public record Sesion(String token, String rol, String nombre, Long usuarioId, Integer grado) {
    }

    // ---------- Estudiantes ----------
    public record Insignia(String codigo, String nombre, String descripcion, String icono) {
    }

    public record Estudiante(Long id, String nombres, Integer grado, Integer puntos, List<Insignia> insignias) {
    }

    public record EstudianteRegistro(@NotBlank @Size(max = 200) String nombres,
                                     @NotNull @Min(1) @Max(5) Integer grado,
                                     @NotBlank @Size(min = 6, max = 72) String contrasena) {
    }

    // ---------- Lecturas ----------
    /** tipo: LITERAL | INFERENCIAL | CRITICA. respuestaCorrecta: índice de la opción (null en críticas). */
    public record Pregunta(Long id, @NotNull String tipo, @NotBlank String enunciado,
                           List<String> opciones, Integer respuestaCorrecta) {
    }

    /** dificultad: BASICA | INTERMEDIA | AVANZADA. */
    public record Lectura(Long id, @NotBlank @Size(max = 200) String titulo, @NotBlank @Size(max = 100) String area,
                          @NotNull String dificultad, @NotNull @Min(1) @Max(5) Integer grado,
                          @NotBlank String texto, @NotNull @Valid List<Pregunta> preguntas) {
    }

    // ---------- Evaluaciones ----------
    public record RespuestaPregunta(@NotNull Long preguntaId, Integer opcion, String texto) {
    }

    public record EnvioRespuestas(@NotNull Long lecturaId, @NotNull Long estudianteId,
                                  @NotNull @Valid List<RespuestaPregunta> respuestas) {
    }

    public record DesgloseNivel(String tipo, double correctas, int total, int pendientes) {
    }

    public record Resultado(Long id, Long lecturaId, String lecturaTitulo, Long estudianteId, int nota,
                            List<DesgloseNivel> desglose, List<String> retroalimentacion, int puntosGanados,
                            List<Insignia> insigniasNuevas, LocalDateTime fecha) {
    }

    public record RespuestaCriticaPendiente(Long id, Long resultadoId, String estudianteNombre, Integer grado,
                                            String lecturaTitulo, String enunciado, String texto) {
    }

    /** puntaje: 0 | 0.5 | 1. */
    public record RevisionCritica(@NotNull @DecimalMin("0") @DecimalMax("1") Double puntaje, String comentario) {
    }

    /** precisionOral: promedio del porcentaje de lectura correcta en voz alta (null si no hay). */
    public record RegistroSeguimiento(Long estudianteId, String estudianteNombre, Integer grado,
                                      int lecturasCompletadas, double promedio, List<DesgloseNivel> desglose,
                                      int lecturasOrales, Double precisionOral) {
    }

    // ---------- Lectura en voz alta ----------
    public record EnvioLecturaOral(@NotNull Long lecturaId, @NotNull Long estudianteId,
                                   @NotNull @Min(1) @Max(5000) Integer palabrasTotal,
                                   @NotNull @Min(0) Integer correctas,
                                   @NotNull @Min(0) Integer aproximadas,
                                   @NotNull @Min(0) Integer omitidas,
                                   @NotNull @Min(1) @Max(7200) Integer duracionSegundos) {
    }

    /** precision: porcentaje 0–100 calculado en el servidor (las palabras aproximadas valen la mitad). */
    public record ResultadoLecturaOral(Long id, Long lecturaId, String lecturaTitulo, Long estudianteId,
                                       int palabrasTotal, int correctas, int aproximadas, int omitidas,
                                       int duracionSegundos, double precision, int palabrasPorMinuto,
                                       LocalDateTime fecha) {
    }

    // ---------- Superadministrador ----------
    public record EstudiantesGrado(int grado, long estudiantes) {
    }

    public record ResumenSistema(long estudiantes, long docentes, long lecturas, long evaluaciones,
                                 long evaluacionesPendientes, double promedioGeneral,
                                 List<EstudiantesGrado> estudiantesPorGrado) {
    }

    /** rol: ESTUDIANTE | DOCENTE | ADMINISTRADOR. */
    public record UsuarioSistema(Long id, String usuario, String nombre, String rol, Integer grado,
                                 boolean activo, int puntos, long evaluaciones, LocalDateTime fechaCreacion) {
    }

    public record NuevoDocente(@NotBlank @Size(min = 3, max = 50) String usuario,
                               @NotBlank @Size(max = 100) String nombres,
                               @NotBlank @Size(max = 100) String apellidos,
                               @NotBlank @Size(min = 6, max = 72) String contrasena,
                               @NotNull @Min(1) @Max(5) Integer grado) {
    }

    public record CambioContrasena(@NotBlank @Size(min = 6, max = 72) String contrasena) {
    }

    public record CambioEstado(@NotNull Boolean activo) {
    }
}
