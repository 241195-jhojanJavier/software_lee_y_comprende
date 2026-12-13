package pe.edu.unamba.leeycomprende.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.LocalDateTime;
import java.util.Map;

public record ApiErrorResponse(
        LocalDateTime fecha,
        int estado,
        String mensaje,
        Map<String, String> errores
) {
    /** El frontend Angular muestra el campo "message" del cuerpo de error. */
    @JsonProperty("message")
    public String message() {
        return mensaje;
    }
}
