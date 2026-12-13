package pe.edu.unamba.leeycomprende.repository;

import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.entity.Rol;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long>, JpaSpecificationExecutor<Usuario> {
    Optional<Usuario> findByUsername(String username);
    boolean existsByUsername(String username);

    List<Usuario> findByRolAndGradoAndActivoTrueOrderByNombresAscApellidosAsc(Rol rol, Byte grado);

    List<Usuario> findByRolAndActivoTrueOrderByGradoAscNombresAscApellidosAsc(Rol rol);

    long countByRolAndActivoTrue(Rol rol);

    long countByRolAndGradoAndActivoTrue(Rol rol, Byte grado);
}
