package pe.edu.unamba.leeycomprende.controller;

import org.springframework.security.access.AccessDeniedException;
import pe.edu.unamba.leeycomprende.entity.Rol;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.security.AlcanceDocente;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.LecturaPortalService;

import java.util.List;

@RestController
@RequestMapping("/api/lecturas")
@Tag(name = "Lecturas", description = "Gestión de lecturas y preguntas")
public class LecturaController {

    private final LecturaPortalService lecturaPortalService;

    public LecturaController(LecturaPortalService lecturaPortalService) {
        this.lecturaPortalService = lecturaPortalService;
    }

    @GetMapping
    @Operation(summary = "Lista las lecturas activas con filtros opcionales (Criteria JPA)")
    public List<PortalDto.Lectura> listar(@RequestParam(required = false) Integer grado,
                                          @RequestParam(required = false) String area,
                                          @RequestParam(required = false) String dificultad,
                                          @AuthenticationPrincipal UserDetails usuario) {
        // Docentes y estudiantes solo ven las lecturas de su grado.
        Integer permitido = gradoVisible(usuario);
        return lecturaPortalService.listar(esDocente(usuario), permitido != null ? permitido : grado, area, dificultad);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una lectura con sus preguntas")
    public PortalDto.Lectura obtener(@PathVariable Long id, @AuthenticationPrincipal UserDetails usuario) {
        PortalDto.Lectura lectura = lecturaPortalService.obtener(id, esDocente(usuario));
        Integer permitido = gradoVisible(usuario);
        if (permitido != null && !permitido.equals(lectura.grado())) {
            throw new AccessDeniedException("Solo puedes ver lecturas de tu grado.");
        }
        return lectura;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Crea una lectura con sus preguntas")
    public PortalDto.Lectura crear(@Valid @RequestBody PortalDto.Lectura lectura,
                                   @AuthenticationPrincipal UserDetails usuario) {
        return lecturaPortalService.crear(lectura, usuario.getUsername());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Actualiza una lectura y sus preguntas")
    public PortalDto.Lectura actualizar(@PathVariable Long id, @Valid @RequestBody PortalDto.Lectura lectura,
                                        @AuthenticationPrincipal UserDetails usuario) {
        return lecturaPortalService.actualizar(id, lectura, usuario.getUsername());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Desactiva una lectura")
    public void eliminar(@PathVariable Long id, @AuthenticationPrincipal UserDetails usuario) {
        lecturaPortalService.eliminar(id, usuario.getUsername());
    }

    /** Grado al que se limita la consulta, o null si el usuario puede ver todos. */
    private static Integer gradoVisible(UserDetails usuario) {
        if (!(usuario instanceof Usuario u)) {
            return null;
        }
        if (u.getRol() == Rol.ESTUDIANTE) {
            return u.getGrado() == null ? null : u.getGrado().intValue();
        }
        return AlcanceDocente.gradoPermitido(u);
    }

    /** Los estudiantes no reciben la respuesta correcta de las preguntas. */
    static boolean esDocente(UserDetails usuario) {
        return usuario != null && usuario.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_DOCENTE") || a.getAuthority().equals("ROLE_ADMINISTRADOR"));
    }
}
