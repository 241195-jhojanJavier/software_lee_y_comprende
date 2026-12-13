package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.Lectura;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface LecturaRepository extends JpaRepository<Lectura, Long>, JpaSpecificationExecutor<Lectura> {
    List<Lectura> findByActivoTrueOrderByGradoAscIdAsc();

    long countByActivoTrue();
}
