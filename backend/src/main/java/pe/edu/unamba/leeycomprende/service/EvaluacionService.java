package pe.edu.unamba.leeycomprende.service;

import pe.edu.unamba.leeycomprende.dto.request.CrearEvaluacionRequest;
import pe.edu.unamba.leeycomprende.dto.request.RevisarCriticaRequest;
import pe.edu.unamba.leeycomprende.dto.response.EvaluacionResponse;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;

import java.util.List;

public interface EvaluacionService {
    EvaluacionResponse crear(CrearEvaluacionRequest request, String estudianteUsername);
    EvaluacionResponse revisarCritica(Long id, RevisarCriticaRequest request);
    List<EvaluacionResponse> buscar(Integer grado, Long lecturaId, Long estudianteId, EstadoEvaluacion estado);
    EvaluacionResponse obtener(Long id);
}
