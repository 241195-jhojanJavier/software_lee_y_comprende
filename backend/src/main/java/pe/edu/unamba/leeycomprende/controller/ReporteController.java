package pe.edu.unamba.leeycomprende.controller;

import pe.edu.unamba.leeycomprende.dto.response.ReporteResponse;
import pe.edu.unamba.leeycomprende.service.ReporteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import pe.edu.unamba.leeycomprende.entity.Usuario;
import pe.edu.unamba.leeycomprende.security.AlcanceDocente;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
@PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Reportes", description = "Resultados y distribución de dificultad")
public class ReporteController {
    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    @GetMapping
    @Operation(summary = "Genera el resumen de resultados y dificultad predominante")
    @ApiResponse(responseCode = "200", description = "Reporte generado")
    public ReporteResponse generar(
            @RequestParam(required = false) Integer grado,
            @RequestParam(required = false) Long lecturaId,
            @RequestParam(required = false) Long estudianteId,
            @AuthenticationPrincipal UserDetails usuario) {
        // Un docente solo ve su grado, pida lo que pida; el superadministrador usa el filtro tal cual.
        Integer permitido = usuario instanceof Usuario u ? AlcanceDocente.gradoPermitido(u) : null;
        return reporteService.generar(permitido != null ? permitido : grado, lecturaId, estudianteId);
    }
}
