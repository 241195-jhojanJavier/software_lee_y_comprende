package pe.edu.unamba.leeycomprende.specification;

import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import org.springframework.data.jpa.domain.Specification;

public final class EvaluacionSpecification {
    private EvaluacionSpecification() {
    }

    public static Specification<Evaluacion> conFiltros(Integer grado, Long lecturaId,
                                                        Long estudianteId, EstadoEvaluacion estado) {
        return (root, query, criteriaBuilder) -> {
            var predicates = criteriaBuilder.conjunction();
            if (grado != null) {
                var estudiante = root.join("estudiante");
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.equal(estudiante.get("grado"), grado.byteValue()));
            }
            if (lecturaId != null) {
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.equal(root.get("lectura").get("id"), lecturaId));
            }
            if (estudianteId != null) {
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.equal(root.get("estudiante").get("id"), estudianteId));
            }
            if (estado != null) {
                predicates = criteriaBuilder.and(predicates, criteriaBuilder.equal(root.get("estado"), estado));
            }
            return predicates;
        };
    }
}
