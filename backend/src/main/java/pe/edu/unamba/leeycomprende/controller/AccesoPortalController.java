package pe.edu.unamba.leeycomprende.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.AccesoPortalService;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Acceso al portal", description = "Inicio de sesión usado por el frontend")
public class AccesoPortalController {

    private final AccesoPortalService accesoPortalService;

    public AccesoPortalController(AccesoPortalService accesoPortalService) {
        this.accesoPortalService = accesoPortalService;
    }

    @PostMapping("/docente/login")
    @Operation(summary = "Ingreso del docente con usuario y contraseña")
    public PortalDto.Sesion loginDocente(@Valid @RequestBody PortalDto.CredencialesDocente credenciales) {
        return accesoPortalService.loginDocente(credenciales);
    }

    @PostMapping("/estudiante/login")
    @Operation(summary = "Ingreso del estudiante eligiendo su nombre")
    public PortalDto.Sesion loginEstudiante(@Valid @RequestBody PortalDto.LoginEstudiante login) {
        return accesoPortalService.loginEstudiante(login);
    }
}
