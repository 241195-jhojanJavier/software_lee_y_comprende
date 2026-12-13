package pe.edu.unamba.leeycomprende.service;

import pe.edu.unamba.leeycomprende.dto.response.ReporteResponse;

public interface ReporteService {
    ReporteResponse generar(Integer grado, Long lecturaId, Long estudianteId);
}
