package pe.edu.unamba.leeycomprende.service;

import pe.edu.unamba.leeycomprende.dto.request.ActualizarLecturaRequest;
import pe.edu.unamba.leeycomprende.dto.request.LecturaRequest;
import pe.edu.unamba.leeycomprende.dto.response.LecturaResponse;
import pe.edu.unamba.leeycomprende.entity.Dificultad;

import java.util.List;

public interface LecturaService {
    List<LecturaResponse> buscar(Integer grado, String areaTematica, Dificultad dificultad, Boolean activo);
    LecturaResponse obtener(Long id);
    LecturaResponse crear(LecturaRequest request, String username);
    LecturaResponse actualizar(Long id, ActualizarLecturaRequest request, String username);
    void desactivar(Long id, String username);
}
