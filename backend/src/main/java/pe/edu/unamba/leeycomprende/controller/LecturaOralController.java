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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.LecturaOralPortalService;

import java.util.List;

@RestController
@Tag(name = "Lectura en voz alta", description = "Resultados del reconocimiento de voz al leer")
public class LecturaOralController {

    private final LecturaOralPortalService lecturaOralPortalService;

    public LecturaOralController(LecturaOralPortalService lecturaOralPortalService) {
        this.lecturaOralPortalService = lecturaOralPortalService;
    }

    @PostMapping("/api/lecturas-orales")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ESTUDIANTE')")
    @Operation(summary = "Registra el resultado de una lectura en voz alta del estudiante")
    public PortalDto.ResultadoLecturaOral registrar(@Valid @RequestBody PortalDto.EnvioLecturaOral envio,
                                                     @AuthenticationPrincipal UserDetails usuario) {
        return lecturaOralPortalService.registrar(envio, usuario.getUsername());
    }

    @GetMapping("/api/estudiantes/{id}/lecturas-orales")
    @Operation(summary = "Historial de lecturas en voz alta de un estudiante")
    public List<PortalDto.ResultadoLecturaOral> historial(@PathVariable Long id,
                                                          @AuthenticationPrincipal UserDetails usuario) {
        return lecturaOralPortalService.historial(id, usuario.getUsername());
    }
}
