package pe.edu.unamba.leeycomprende.dto.response;

import pe.edu.unamba.leeycomprende.entity.Dificultad;

import java.math.BigDecimal;
import java.util.Map;

public record ReporteResponse(
        Integer grado,
        long totalEvaluaciones,
        long evaluacionesPendientes,
        BigDecimal promedioVigesimal,
        Dificultad dificultadPredominante,
        Map<Dificultad, Long> lecturasPorDificultad
) {
}
