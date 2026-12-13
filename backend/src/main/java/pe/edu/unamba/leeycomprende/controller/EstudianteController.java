package pe.edu.unamba.leeycomprende.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unamba.leeycomprende.dto.portal.PortalDto;
import pe.edu.unamba.leeycomprende.service.portal.AccesoPortalService;
import pe.edu.unamba.leeycomprende.service.portal.EvaluacionPortalService;

import java.util.List;

@RestController
@RequestMapping("/api/estudiantes")
@Tag(name = "Estudiantes", description = "Listado, registro y resultados de estudiantes")
public class EstudianteController {

    private final AccesoPortalService accesoPortalService;
    private final EvaluacionPortalService evaluacionPortalService;

    public EstudianteController(AccesoPortalService accesoPortalService,
                                EvaluacionPortalService evaluacionPortalService) {
        this.accesoPortalService = accesoPortalService;
        this.evaluacionPortalService = evaluacionPortalService;
    }

    /** Público: la pantalla de ingreso muestra los nombres del grado elegido. */
    @GetMapping
    @Operation(summary = "Lista los estudiantes de un grado")
    public List<PortalDto.Estudiante> listar(@RequestParam int grado) {
        return accesoPortalService.listarPorGrado(grado);
    }

    /** Público: un estudiante nuevo se registra antes de ingresar. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra un estudiante nuevo")
    public PortalDto.Estudiante registrar(@Valid @RequestBody PortalDto.EstudianteRegistro registro) {
        return accesoPortalService.registrar(registro);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un estudiante con sus puntos e insignias")
    public PortalDto.Estudiante obtener(@PathVariable Long id) {
        return accesoPortalService.obtener(id);
    }

    @GetMapping("/{id}/resultados")
    @Operation(summary = "Historial de resultados del estudiante")
    public List<PortalDto.Resultado> resultados(@PathVariable Long id, @AuthenticationPrincipal UserDetails usuario) {
        return evaluacionPortalService.historial(id, usuario.getUsername());
    }
}
