package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.Pregunta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

public interface PreguntaRepository extends JpaRepository<Pregunta, Long>, JpaSpecificationExecutor<Pregunta> {
    List<Pregunta> findByLecturaIdOrderById(Long lecturaId);
}
