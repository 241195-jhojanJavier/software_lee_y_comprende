import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { configurarModoSimulado, iniciarSesion } from '../../testing/test-utils';
import { EventosVoz, ReconocimientoVozService } from '../services/core/reconocimiento-voz.service';
import { EstudianteMenuView } from './estudiante-menu/estudiante-menu.view';
import { LecturaEvaluacionView } from './lectura-evaluacion/lectura-evaluacion.view';
import { LoginView } from './login/login.view';
import { ResultadosView } from './resultados/resultados.view';

function botones(fixture: ComponentFixture<unknown>, texto: string): HTMLButtonElement[] {
  const html = fixture.nativeElement as HTMLElement;
  return Array.from(html.querySelectorAll('button')).filter((b) => b.textContent?.includes(texto));
}

describe('Vistas del estudiante', () => {
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    configurarModoSimulado();
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('LoginView: selector de modo, grados y estudiantes', async () => {
    const fixture = TestBed.createComponent(LoginView);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Micaela Bastidas Puyucahua');
    botones(fixture, '2.º')[0].click();
    await fixture.whenStable();
    expect(html.textContent).toContain('Rosa Condori Apaza');
    botones(fixture, 'Rosa Condori')[0].click();
    await fixture.whenStable();
    expect(navegar).not.toHaveBeenCalled();
    expect(html.textContent).toContain('Escribe tu contraseña');
    const clave = html.querySelector<HTMLInputElement>('#clave-estudiante');
    clave!.value = '123456';
    clave!.dispatchEvent(new Event('input'));
    html.querySelector<HTMLFormElement>('.login__clave')?.dispatchEvent(new Event('submit'));
    expect(navegar).toHaveBeenCalledWith(['/estudiante']);

    html.querySelector<HTMLFormElement>('.login__registro')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(html.textContent).toContain('mínimo 3 letras');

    botones(fixture, 'Docente')[0].click();
    await fixture.whenStable();
    html.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(html.textContent).toContain('Ingresa tu usuario');
    expect(html.textContent).toContain('Ingresa tu contraseña');
  });

  it('LoginView: recarga la lista al cambiar de grado', async () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(LoginView);
    await fixture.whenStable();
    botones(fixture, '5.º')[0].click();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Camila');
  });

  it('EstudianteMenuView: catálogo, progreso, insignias y retos', async () => {
    iniciarSesion('ESTUDIANTE', 1);
    const fixture = TestBed.createComponent(EstudianteMenuView);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.textContent).toContain('Ana Quispe Mamani');
    expect(html.textContent).toContain('Primera lectura');
    expect(html.querySelectorAll('.lectura')).toHaveLength(2);
    expect(html.textContent).toContain('✔ Leída');
    botones(fixture, 'Leer ahora')[0].click();
    expect(navegar).toHaveBeenCalledWith(['/estudiante/lectura', 2]);
    botones(fixture, 'Aceptar reto')[0].click();
    expect(botones(fixture, '2.º')).toHaveLength(0);
    expect(html.textContent).toContain('Lecturas de 1.º grado');
    const busqueda = html.querySelector<HTMLInputElement>('#busqueda');
    if (busqueda) {
      busqueda.value = 'zzz';
      busqueda.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    expect(html.textContent).toContain('No hay lecturas que coincidan');
    botones(fixture, 'Limpiar')[0].click();
  });

  it('EstudianteMenuView: estado vacío y error', async () => {
    iniciarSesion('ESTUDIANTE', 999);
    const fixture = TestBed.createComponent(EstudianteMenuView);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.alerta-error')).not.toBeNull();
    expect(html.textContent).toContain('Completa una lectura para ganar');
  });

  it('LecturaEvaluacionView: muestra texto, valida y envía respuestas', async () => {
    iniciarSesion('ESTUDIANTE', 2);
    const fixture = TestBed.createComponent(LecturaEvaluacionView);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('h1')?.textContent).toContain('El colibrí y el incendio');
    expect(html.textContent).toContain('Área: Comunicación');

    html.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(html.textContent).toContain('Responde todas las preguntas');
    expect(html.textContent).toContain('Elige una respuesta.');

    html.querySelectorAll<HTMLFieldSetElement>('fieldset').forEach((fs) =>
      fs.querySelector<HTMLInputElement>('input[type=radio]')?.click(),
    );
    const area = html.querySelector<HTMLTextAreaElement>('textarea');
    if (area) {
      area.value = 'Opino que el colibrí nos enseña a colaborar siempre.';
      area.dispatchEvent(new Event('input'));
    }
    botones(fixture, 'Enviar respuestas')[0].click();
    await fixture.whenStable();
    expect(navegar).toHaveBeenCalledWith(['/estudiante/resultados', expect.any(Number)]);
    botones(fixture, 'Volver')[0].click();
  });

  it('LecturaEvaluacionView: lee en voz alta con el micrófono y resalta las palabras', async () => {
    let eventos: EventosVoz | null = null;
    const voz = TestBed.inject(ReconocimientoVozService);
    vi.spyOn(voz, 'soportado').mockReturnValue(true);
    vi.spyOn(voz, 'solicitarMicrofono').mockResolvedValue();
    vi.spyOn(voz, 'iniciar').mockImplementation((e: EventosVoz) => {
      eventos = e;
      return { detener: () => undefined };
    });
    iniciarSesion('ESTUDIANTE', 2);
    const fixture = TestBed.createComponent(LecturaEvaluacionView);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    const microfono = () => html.querySelector<HTMLButtonElement>('.voz__microfono');
    expect(html.textContent).toContain('Leer en voz alta');
    expect(html.querySelector('.palabra')).toBeNull();

    microfono()?.click();
    await fixture.whenStable();
    await fixture.whenStable();
    expect(microfono()?.getAttribute('aria-pressed')).toBe('true');
    expect(html.textContent).toContain('Te estoy escuchando');
    (eventos as EventosVoz | null)?.alResultado('un día se desató un gran incendio', '');
    await fixture.whenStable();
    expect(html.querySelectorAll('.palabra--CORRECTA').length).toBeGreaterThanOrEqual(7);
    expect(html.querySelector('.texto__contenido')?.textContent).toContain('Un día se desató un gran incendio en el bosque.');

    microfono()?.click();
    await fixture.whenStable();
    expect(html.querySelector('.voz__resultado')?.textContent).toContain('leído correctamente');
    expect(html.querySelectorAll('.texto__contenido .palabra--OMITIDA').length).toBeGreaterThan(0);
    expect(html.textContent).toContain('Resultado guardado');
    botones(fixture, 'Intentar de nuevo')[0].click();
    await fixture.whenStable();
  });

  it('LecturaEvaluacionView: avisa si el navegador no reconoce la voz', async () => {
    vi.spyOn(TestBed.inject(ReconocimientoVozService), 'soportado').mockReturnValue(false);
    iniciarSesion('ESTUDIANTE', 2);
    const fixture = TestBed.createComponent(LecturaEvaluacionView);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    html.querySelector<HTMLButtonElement>('.voz__microfono')?.click();
    await fixture.whenStable();
    expect(html.querySelector('.voz__error')?.textContent).toContain('Chrome');
  });

  it('LecturaEvaluacionView: lectura inexistente', async () => {
    const fixture = TestBed.createComponent(LecturaEvaluacionView);
    fixture.componentRef.setInput('id', '999');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alerta-error')).not.toBeNull();
  });

  it('ResultadosView: nota vigesimal, desglose y retroalimentación', async () => {
    const fixture = TestBed.createComponent(ResultadosView);
    fixture.componentRef.setInput('id', '1');
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.nota__valor')?.textContent).toContain('/20');
    expect(html.textContent).toContain('Pendiente de revisión');
    expect(html.querySelectorAll('.retro li').length).toBeGreaterThan(0);
    botones(fixture, 'Volver a leer')[0].click();
    botones(fixture, 'Ir a mis lecturas')[0].click();
    expect(navegar).toHaveBeenCalledTimes(2);
  });

  it('ResultadosView: resultado inexistente', async () => {
    const fixture = TestBed.createComponent(ResultadosView);
    fixture.componentRef.setInput('id', '999');
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.alerta-error')).not.toBeNull();
  });
});
