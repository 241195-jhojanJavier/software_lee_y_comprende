package pe.edu.unamba.leeycomprende.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.AdministracionPortalService;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Superadministrador", description = "Vista general del sistema y gestión de cuentas")
public class AdministracionController {

    private final AdministracionPortalService administracionService;

    public AdministracionController(AdministracionPortalService administracionService) {
        this.administracionService = administracionService;
    }

    @GetMapping("/resumen")
    @Operation(summary = "Totales generales del sistema")
    public PortalDto.ResumenSistema resumen() {
        return administracionService.resumen();
    }

    @GetMapping("/usuarios")
    @Operation(summary = "Lista todas las cuentas (estudiantes, docentes y administradores)")
    public List<PortalDto.UsuarioSistema> usuarios() {
        return administracionService.usuarios();
    }

    @PostMapping("/docentes")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea una cuenta de docente")
    public PortalDto.UsuarioSistema crearDocente(@Valid @RequestBody PortalDto.NuevoDocente nuevo) {
        return administracionService.crearDocente(nuevo);
    }

    @PutMapping("/usuarios/{id}/contrasena")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Restablece la contraseña de un usuario")
    public void cambiarContrasena(@PathVariable Long id, @Valid @RequestBody PortalDto.CambioContrasena cambio) {
        administracionService.cambiarContrasena(id, cambio);
    }

    @PutMapping("/usuarios/{id}/estado")
    @Operation(summary = "Activa o desactiva una cuenta")
    public PortalDto.UsuarioSistema cambiarEstado(@PathVariable Long id,
                                                  @Valid @RequestBody PortalDto.CambioEstado cambio,
                                                  @AuthenticationPrincipal UserDetails usuario) {
        return administracionService.cambiarEstado(id, cambio, usuario.getUsername());
    }
}
