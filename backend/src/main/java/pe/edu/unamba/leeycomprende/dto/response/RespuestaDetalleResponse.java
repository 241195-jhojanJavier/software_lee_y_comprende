package pe.edu.unamba.leeycomprende.dto.response;

import java.math.BigDecimal;

public record RespuestaDetalleResponse(
        Long id,
        Long preguntaId,
        String respuestaEstudiante,
        Boolean esCorrecta,
        BigDecimal puntajeObtenido,
        String comentarioDocente
) {
}
