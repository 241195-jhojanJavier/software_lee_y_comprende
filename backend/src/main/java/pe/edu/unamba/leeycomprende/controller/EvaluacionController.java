package pe.edu.unamba.leeycomprende.controller;

import io.swagger.v3.oas.annotations.Operation;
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
import pe.edu.unamba.leeycomprende.service.portal.EvaluacionPortalService;

import java.util.List;

@RestController
@RequestMapping("/api/evaluaciones")
@Tag(name = "Evaluaciones", description = "Calificación de lecturas y revisión de respuestas críticas")
public class EvaluacionController {

    private final EvaluacionPortalService evaluacionPortalService;

    public EvaluacionController(EvaluacionPortalService evaluacionPortalService) {
        this.evaluacionPortalService = evaluacionPortalService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ESTUDIANTE')")
    @Operation(summary = "Envía las respuestas de una lectura y devuelve el resultado")
    public PortalDto.Resultado enviar(@Valid @RequestBody PortalDto.EnvioRespuestas envio,
                                      @AuthenticationPrincipal UserDetails usuario) {
        return evaluacionPortalService.evaluar(envio, usuario.getUsername());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un resultado")
    public PortalDto.Resultado obtener(@PathVariable Long id, @AuthenticationPrincipal UserDetails usuario) {
        return evaluacionPortalService.obtener(id, usuario.getUsername());
    }

    @GetMapping("/criticas/pendientes")
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Respuestas críticas pendientes de revisión")
    public List<PortalDto.RespuestaCriticaPendiente> criticasPendientes(@AuthenticationPrincipal UserDetails usuario) {
        return evaluacionPortalService.criticasPendientes(usuario.getUsername());
    }

    @PutMapping("/criticas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('DOCENTE','ADMINISTRADOR')")
    @Operation(summary = "Califica una respuesta crítica (0, 0.5 o 1)")
    public void revisarCritica(@PathVariable Long id, @Valid @RequestBody PortalDto.RevisionCritica revision,
                               @AuthenticationPrincipal UserDetails usuario) {
        evaluacionPortalService.revisarCritica(id, revision, usuario.getUsername());
    }
}
