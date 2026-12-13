package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record CrearEvaluacionRequest(
        @NotNull Long lecturaId,
        @NotEmpty List<@Valid RespuestaRequest> respuestas
) {
}
