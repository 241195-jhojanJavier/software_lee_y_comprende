package pe.edu.unamba.leeycomprende.specification;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import pe.edu.unamba.leeycomprende.entity.Evaluacion;
import pe.edu.unamba.leeycomprende.entity.EstadoEvaluacion;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class EvaluacionSpecificationTest {
    @Test
    void filtraResultadosPorGradoLecturaEstudianteYEstado() {
        Root<Evaluacion> root = mock(Root.class, RETURNS_DEEP_STUBS);
        CriteriaQuery<?> query = mock(CriteriaQuery.class);
        CriteriaBuilder criteriaBuilder = mock(CriteriaBuilder.class, RETURNS_DEEP_STUBS);

        Predicate predicate = EvaluacionSpecification.conFiltros(
                        3, 10L, 15L, EstadoEvaluacion.PENDIENTE_REVISION)
                .toPredicate(root, query, criteriaBuilder);

        assertNotNull(predicate);
        verify(root).join("estudiante");
        verify(root).get("lectura");
        verify(root).get("estudiante");
        verify(root).get("estado");
        verify(criteriaBuilder, org.mockito.Mockito.times(4)).equal(any(), any(Object.class));
    }

    @Test
    void permiteConsultaSinFiltros() {
        Root<Evaluacion> root = mock(Root.class, RETURNS_DEEP_STUBS);
        CriteriaQuery<?> query = mock(CriteriaQuery.class);
        CriteriaBuilder criteriaBuilder = mock(CriteriaBuilder.class, RETURNS_DEEP_STUBS);

        Predicate predicate = EvaluacionSpecification.conFiltros(null, null, null, null)
                .toPredicate(root, query, criteriaBuilder);

        assertNotNull(predicate);
        verify(criteriaBuilder, org.mockito.Mockito.never()).equal(any(), any());
    }
}
