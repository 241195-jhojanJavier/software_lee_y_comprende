package pe.edu.unamba.leeycomprende.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.EvaluacionPortalService;

import java.util.List;

@RestController
@Tag(name = "Seguimiento", description = "Progreso de los estudiantes para el docente")
public class SeguimientoController {

    private final EvaluacionPortalService evaluacionPortalService;

    public SeguimientoController(EvaluacionPortalService evaluacionPortalService) {
        this.evaluacionPortalService = evaluacionPortalService;
    }

    @GetMapping("/api/reportes/seguimiento")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Resumen de lecturas, promedio y desglose por estudiante")
    public List<PortalDto.RegistroSeguimiento> seguimiento(@AuthenticationPrincipal UserDetails usuario) {
        return evaluacionPortalService.seguimiento(usuario.getUsername());
    }
}
