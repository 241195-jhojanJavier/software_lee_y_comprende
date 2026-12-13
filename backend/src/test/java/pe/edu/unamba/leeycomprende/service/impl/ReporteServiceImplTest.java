package pe.edu.unamba.leeycomprende.service.impl;

import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import pe.edu.unamba.leeycomprende.repository.EvaluacionRepository;
import pe.edu.unamba.leeycomprende.repository.LecturaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReporteServiceImplTest {
    @Mock
    private EvaluacionRepository evaluacionRepository;
    @Mock
    private LecturaRepository lecturaRepository;
    @InjectMocks
    private ReporteServiceImpl service;

    @Test
    void resumeNotasPendientesYDificultadPredominante() {
        Evaluacion completa = new Evaluacion();
        completa.setNotaVigesimal(new BigDecimal("15.00"));
        completa.setEstado(EstadoEvaluacion.COMPLETA);
        Evaluacion pendiente = new Evaluacion();
        pendiente.setNotaVigesimal(new BigDecimal("10.00"));
        pendiente.setEstado(EstadoEvaluacion.PENDIENTE_REVISION);
        when(evaluacionRepository.findAll(any(Specification.class))).thenReturn(List.of(completa, pendiente));
        Lectura baja = lectura(Dificultad.BAJA);
        Lectura media1 = lectura(Dificultad.MEDIA);
        Lectura media2 = lectura(Dificultad.MEDIA);
        when(lecturaRepository.findAll(any(Specification.class))).thenReturn(List.of(baja, media1, media2));

        var reporte = service.generar(3, null, null);

        assertEquals(2, reporte.totalEvaluaciones());
        assertEquals(1, reporte.evaluacionesPendientes());
        assertEquals(new BigDecimal("12.50"), reporte.promedioVigesimal());
        assertEquals(Dificultad.MEDIA, reporte.dificultadPredominante());
        assertEquals(0L, reporte.lecturasPorDificultad().get(Dificultad.ALTA));
    }

    @Test
    void devuelvePromedioCeroYSinDificultadCuandoNoHayDatos() {
        when(evaluacionRepository.findAll(any(Specification.class))).thenReturn(List.of());
        when(lecturaRepository.findAll(any(Specification.class))).thenReturn(List.of());

        var reporte = service.generar(null, null, null);

        assertEquals(BigDecimal.ZERO, reporte.promedioVigesimal());
        assertNull(reporte.dificultadPredominante());
    }

    private Lectura lectura(Dificultad dificultad) {
        Lectura lectura = new Lectura();
        lectura.setDificultad(dificultad);
        return lectura;
    }
}
