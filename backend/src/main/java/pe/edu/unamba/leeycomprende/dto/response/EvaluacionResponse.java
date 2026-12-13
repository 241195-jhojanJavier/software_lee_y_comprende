package pe.edu.unamba.leeycomprende.dto.response;

import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EvaluacionResponse(
        Long id,
        Long estudianteId,
        Long lecturaId,
        BigDecimal notaVigesimal,
        BigDecimal puntajeLiteral,
        BigDecimal puntajeInferencial,
        BigDecimal puntajeCritica,
        EstadoEvaluacion estado,
        String retroalimentacion,
        LocalDateTime fechaEvaluacion,
        List<RespuestaDetalleResponse> respuestas
) {
}
