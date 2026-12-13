package pe.edu.unamba.leeycomprende.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;

import java.math.BigDecimal;

public record PreguntaRequest(
        @NotBlank String enunciado,
        @NotNull NivelComprension nivelComprension,
        @NotNull TipoPregunta tipoPregunta,
        @Size(max = 255) String opcionA,
        @Size(max = 255) String opcionB,
        @Size(max = 255) String opcionC,
        @Size(max = 255) String opcionD,
        @Pattern(regexp = "[A-Da-d]") String respuestaCorrecta,
        @NotNull @DecimalMin(value = "0.01") BigDecimal puntaje
) {
}
