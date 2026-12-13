package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pe.edu.unamba.leeycomprende.entity.Dificultad;

import java.util.List;

public record LecturaRequest(
        @NotBlank @Size(max = 200) String titulo,
        @NotNull @Min(1) @Max(5) Integer grado,
        @NotBlank @Size(max = 100) String areaTematica,
        @NotNull Dificultad dificultad,
        @NotBlank String contenido,
        @NotEmpty List<@Valid PreguntaRequest> preguntas
) {
}
