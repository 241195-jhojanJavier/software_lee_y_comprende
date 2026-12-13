import { ComponentFixture, TestBed } from '@angular/core/testing';
import { configurarModoSimulado, iniciarSesion } from '../../../testing/test-utils';
import { NavegadorService } from '../../services/core/navegador.service';
import { PdfExportService } from '../../services/pdf-export.service';
import { DocenteReportesView } from './docente-reportes.view';

describe('DocenteReportesView', () => {
  let fixture: ComponentFixture<DocenteReportesView>;
  let html: HTMLElement;

  const boton = (texto: string): HTMLButtonElement => {
    const encontrado = Array.from(html.querySelectorAll('button')).find((b) => b.textContent?.includes(texto));
    if (!encontrado) {
      throw new Error(`Botón no encontrado: ${texto}`);
    }
    return encontrado;
  };

  beforeEach(async () => {
    configurarModoSimulado();
    iniciarSesion('DOCENTE');
    fixture = TestBed.createComponent(DocenteReportesView);
    html = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('muestra la tabla de seguimiento con dificultad predominante y exporta/imprime', async () => {
    expect(html.querySelectorAll('tbody tr')).toHaveLength(7);
    expect(html.textContent).toContain('dificultad predominante del grupo');
    const exportar = vi.spyOn(TestBed.inject(PdfExportService), 'exportarTabla').mockResolvedValue();
    const imprimir = vi.spyOn(TestBed.inject(NavegadorService), 'imprimir').mockImplementation(() => undefined);
    boton('Exportar PDF').click();
    boton('Imprimir').click();
    await fixture.whenStable();
    expect(exportar).toHaveBeenCalled();
    expect(imprimir).toHaveBeenCalled();

    const select = html.querySelector<HTMLSelectElement>('#seg-dificultad');
    if (select) {
      select.value = 'CRITICA';
      select.dispatchEvent(new Event('change'));
    }
    await fixture.whenStable();
    expect(html.textContent).toContain('No hay estudiantes que coincidan');
    boton('Limpiar').click();
  });

  it('abre la ficha personalizada del estudiante y la exporta', async () => {
    const exportar = vi.spyOn(TestBed.inject(PdfExportService), 'exportarDocumento').mockResolvedValue();
    boton('Ana Quispe Mamani').click();
    await fixture.whenStable();
    const ficha = html.querySelector('.ficha');
    expect(ficha?.textContent).toContain('Ficha del estudiante');
    expect(ficha?.textContent).toContain('Niveles de comprensión');
    expect(ficha?.textContent).toContain('Recomendaciones pedagógicas');
    expect(ficha?.textContent).toContain('Lectura en voz alta');
    expect(ficha?.querySelectorAll('tbody tr')).toHaveLength(2);
    Array.from(ficha?.querySelectorAll('button') ?? []).find((b) => b.textContent?.includes('Exportar PDF'))?.click();
    await fixture.whenStable();
    expect(exportar).toHaveBeenCalled();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await fixture.whenStable();
    expect(html.querySelector('.ficha')).toBeNull();

    html.querySelector<HTMLTableRowElement>('.seg__fila')?.click();
    await fixture.whenStable();
    expect(html.querySelector('.ficha')).not.toBeNull();
    html.querySelector<HTMLButtonElement>('.ficha__cerrar')?.click();
    await fixture.whenStable();
    expect(html.querySelector('.ficha')).toBeNull();
  });

  it('permite revisar respuestas críticas pendientes', async () => {
    expect(html.querySelector('.docente__contador')?.textContent).toContain('3');
    boton('Revisión crítica').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.revision__item')).toHaveLength(3);
    boton('Logrado').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.revision__item')).toHaveLength(2);
    boton('En proceso').click();
    await fixture.whenStable();
    boton('No logrado').click();
    await fixture.whenStable();
    expect(html.textContent).toContain('No hay respuestas críticas pendientes');
    boton('Seguimiento').click();
    await fixture.whenStable();
    expect(html.querySelector('.docente__contador')).toBeNull();
  });

  it('gestiona lecturas: listar, crear con validación, editar y eliminar', async () => {
    boton('Lecturas y preguntas').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('tbody tr')).toHaveLength(10);
    boton('3.º').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('tbody tr')).toHaveLength(2);

    boton('Nueva lectura').click();
    await fixture.whenStable();
    boton('+ Crítico').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.editor__pregunta')).toHaveLength(2);
    html.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(html.textContent).toContain('El título es obligatorio');
    expect(html.textContent).toContain('Completa al menos 2 opciones');
    boton('Quitar pregunta').click();
    boton('Cancelar').click();
    await fixture.whenStable();

    boton('Editar').click();
    await fixture.whenStable();
    expect(html.querySelector('h2')?.textContent).toContain('Editar lectura');
    boton('Guardar lectura').click();
    await fixture.whenStable();

    vi.spyOn(TestBed.inject(NavegadorService), 'confirmar').mockReturnValue(true);
    boton('Eliminar').click();
    await fixture.whenStable();
    expect(html.querySelectorAll('tbody tr')).toHaveLength(1);
  });
});
