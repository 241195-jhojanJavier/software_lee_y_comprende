package pe.edu.unamba.leeycomprende.dto.response;

import pe.edu.unamba.leeycomprende.entity.Dificultad;

import java.time.LocalDateTime;
import java.util.List;

public record LecturaResponse(
        Long id,
        String titulo,
        Integer grado,
        String areaTematica,
        Dificultad dificultad,
        String contenido,
        Long docenteId,
        Boolean activo,
        LocalDateTime fechaCreacion,
        List<PreguntaResponse> preguntas
) {
}
