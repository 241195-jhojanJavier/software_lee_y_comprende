package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface EvaluacionRepository extends JpaRepository<Evaluacion, Long>, JpaSpecificationExecutor<Evaluacion> {
    List<Evaluacion> findByEstudianteIdOrderByFechaEvaluacionDesc(Long estudianteId);

    long countByEstudianteId(Long estudianteId);

    List<Evaluacion> findByEstudianteIdAndLecturaId(Long estudianteId, Long lecturaId);

    long countByEstado(EstadoEvaluacion estado);

    @Query("select avg(e.notaVigesimal) from Evaluacion e")
    Double promedioNotas();

    /** Filas [estudianteId, cantidad de evaluaciones]. */
    @Query("select e.estudiante.id, count(e) from Evaluacion e group by e.estudiante.id")
    List<Object[]> contarPorEstudiante();
}
