package pe.edu.unamba.leeycomprende.dto.response;

import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import pe.edu.unamba.leeycomprende.entity.TipoPregunta;

import java.math.BigDecimal;

public record PreguntaResponse(
        Long id,
        String enunciado,
        NivelComprension nivelComprension,
        TipoPregunta tipoPregunta,
        String opcionA,
        String opcionB,
        String opcionC,
        String opcionD,
        BigDecimal puntaje
) {
}
