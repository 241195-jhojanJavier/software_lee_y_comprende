package pe.edu.unamba.leeycomprende.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record RespaldoResponse(
        LocalDateTime generadoEn,
        List<UsuarioResponse> usuarios,
        List<LecturaResponse> lecturas,
        List<EvaluacionResponse> evaluaciones
) {
}
