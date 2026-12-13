package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.constraints.NotNull;

public record RespuestaRequest(
        @NotNull Long preguntaId,
        String respuesta
) {
}
