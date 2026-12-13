package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record RevisarCriticaRequest(
        @NotEmpty List<@Valid RespuestaRevisionRequest> respuestas,
        @Size(max = 2000) String retroalimentacion
) {
}
