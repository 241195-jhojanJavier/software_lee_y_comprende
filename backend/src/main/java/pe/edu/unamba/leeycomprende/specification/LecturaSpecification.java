package pe.edu.unamba.leeycomprende.specification;

import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

public final class LecturaSpecification {
    private LecturaSpecification() {
    }

    public static Specification<Lectura> conFiltros(Integer grado, String areaTematica,
                                                     Dificultad dificultad, Boolean activo) {
        return (root, query, criteriaBuilder) -> {
            var predicates = criteriaBuilder.conjunction();
            if (grado != null) {
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.equal(root.get("grado"), grado.byteValue()));
            }
            if (areaTematica != null && !areaTematica.isBlank()) {
                String area = "%" + areaTematica.trim().toLowerCase(Locale.ROOT) + "%";
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.like(criteriaBuilder.lower(root.get("areaTematica")), area));
            }
            if (dificultad != null) {
                predicates = criteriaBuilder.and(predicates,
                        criteriaBuilder.equal(root.get("dificultad"), dificultad));
            }
            if (activo != null) {
                predicates = criteriaBuilder.and(predicates, criteriaBuilder.equal(root.get("activo"), activo));
            }
            return predicates;
        };
    }
}
