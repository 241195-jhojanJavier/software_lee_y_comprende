package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record RespuestaRevisionRequest(
        @NotNull Long respuestaId,
        @NotNull @DecimalMin("0.00") BigDecimal puntajeObtenido,
        String comentarioDocente
) {
}
