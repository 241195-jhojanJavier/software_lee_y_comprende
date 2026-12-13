package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.EstudianteInsignia;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface EstudianteInsigniaRepository extends JpaRepository<EstudianteInsignia, Long>, JpaSpecificationExecutor<EstudianteInsignia> {
    List<EstudianteInsignia> findByEstudianteIdOrderByFechaObtencionAsc(Long estudianteId);

    boolean existsByEstudianteIdAndInsigniaId(Long estudianteId, Long insigniaId);
}
