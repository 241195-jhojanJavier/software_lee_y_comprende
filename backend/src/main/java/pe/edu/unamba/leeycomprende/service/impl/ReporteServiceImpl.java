package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.dto.response.ReporteResponse;
import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import pe.edu.unamba.leeycomprende.service.ReporteService;
import pe.edu.unamba.leeycomprende.specification.EvaluacionSpecification;
import pe.edu.unamba.leeycomprende.specification.LecturaSpecification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class ReporteServiceImpl implements ReporteService {
    private final EvaluacionRepository evaluacionRepository;
    private final LecturaRepository lecturaRepository;

    public ReporteServiceImpl(EvaluacionRepository evaluacionRepository, LecturaRepository lecturaRepository) {
        this.evaluacionRepository = evaluacionRepository;
        this.lecturaRepository = lecturaRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public ReporteResponse generar(Integer grado, Long lecturaId, Long estudianteId) {
        var evaluaciones = evaluacionRepository.findAll(
                EvaluacionSpecification.conFiltros(grado, lecturaId, estudianteId, null));
        long pendientes = evaluaciones.stream()
                .filter(evaluacion -> evaluacion.getEstado() == EstadoEvaluacion.PENDIENTE_REVISION).count();
        BigDecimal promedio = evaluaciones.stream()
                .map(evaluacion -> evaluacion.getNotaVigesimal())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (!evaluaciones.isEmpty()) {
            promedio = promedio.divide(BigDecimal.valueOf(evaluaciones.size()), 2, RoundingMode.HALF_UP);
        }
        Map<Dificultad, Long> dificultades = contarDificultades(grado);
        Dificultad predominante = dificultades.entrySet().stream()
                .filter(entry -> entry.getValue() > 0)
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse(null);
        return new ReporteResponse(grado, evaluaciones.size(), pendientes, promedio, predominante, dificultades);
    }

    private Map<Dificultad, Long> contarDificultades(Integer grado) {
        Map<Dificultad, Long> conteos = new EnumMap<>(Dificultad.class);
        for (Dificultad dificultad : Dificultad.values()) {
            conteos.put(dificultad, 0L);
        }
        List<pe.edu.unamba.leeycomprende.entity.Lectura> lecturas = lecturaRepository.findAll(
                LecturaSpecification.conFiltros(grado, null, null, true));
        lecturas.forEach(lectura -> conteos.compute(lectura.getDificultad(), (key, value) -> value + 1));
        return conteos;
    }
}
