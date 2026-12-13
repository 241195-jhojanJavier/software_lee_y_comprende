package pe.edu.unamba.leeycomprende.specification;

import pe.edu.unamba.leeycomprende.entity.Dificultad;
import pe.edu.unamba.leeycomprende.entity.Lectura;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class LecturaSpecificationTest {
    @Test
    void aplicaTodosLosFiltrosDinamicosDeLectura() {
        Root<Lectura> root = mock(Root.class, RETURNS_DEEP_STUBS);
        CriteriaQuery<?> query = mock(CriteriaQuery.class);
        CriteriaBuilder criteriaBuilder = mock(CriteriaBuilder.class, RETURNS_DEEP_STUBS);

        Predicate predicate = LecturaSpecification.conFiltros(3, "  cultura  ", Dificultad.MEDIA, true)
                .toPredicate(root, query, criteriaBuilder);

        assertNotNull(predicate);
        verify(root).get("grado");
        verify(root).get("areaTematica");
        verify(root).get("dificultad");
        verify(root).get("activo");
        verify(criteriaBuilder).like(any(), org.mockito.ArgumentMatchers.eq("%cultura%"));
        verify(criteriaBuilder, org.mockito.Mockito.times(3)).equal(any(), any(Object.class));
    }

    @Test
    void omiteFiltrosNulosYAreaEnBlanco() {
        Root<Lectura> root = mock(Root.class, RETURNS_DEEP_STUBS);
        CriteriaQuery<?> query = mock(CriteriaQuery.class);
        CriteriaBuilder criteriaBuilder = mock(CriteriaBuilder.class, RETURNS_DEEP_STUBS);

        Predicate predicate = LecturaSpecification.conFiltros(null, "   ", null, null)
                .toPredicate(root, query, criteriaBuilder);

        assertNotNull(predicate);
        verify(criteriaBuilder, org.mockito.Mockito.never()).equal(any(), any());
        verify(criteriaBuilder, org.mockito.Mockito.never()).like(any(), any(String.class));
    }
}
