package pe.edu.unamba.leeycomprende.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import pe.edu.unamba.leeycomprende.entity.LecturaOral;

import java.util.List;

public interface LecturaOralRepository extends JpaRepository<LecturaOral, Long> {
    List<LecturaOral> findByEstudianteIdOrderByFechaLecturaAsc(Long estudianteId);

    /** Filas [estudianteId, cantidad de lecturas en voz alta, promedio de precisión]. */
    @Query("select o.estudiante.id, count(o), avg(o.precisionLectura) from LecturaOral o group by o.estudiante.id")
    List<Object[]> resumenPorEstudiante();
}
