package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.Insignia;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface InsigniaRepository extends JpaRepository<Insignia, Long>, JpaSpecificationExecutor<Insignia> {
    Optional<Insignia> findByCodigoAndActivaTrue(String codigo);
}
