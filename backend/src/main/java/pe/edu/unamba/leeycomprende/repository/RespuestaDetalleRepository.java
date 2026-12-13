package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.RespuestaDetalle;
import pe.edu.unamba.leeycomprende.entity.NivelComprension;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface RespuestaDetalleRepository extends JpaRepository<RespuestaDetalle, Long>, JpaSpecificationExecutor<RespuestaDetalle> {
    List<RespuestaDetalle> findByPreguntaNivelComprensionAndEsCorrectaIsNullOrderByIdAsc(NivelComprension nivel);

    boolean existsByPreguntaId(Long preguntaId);
}
