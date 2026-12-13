import { TestBed } from '@angular/core/testing';
import { configurarModoSimulado, iniciarSesion } from '../testing/test-utils';
import { App } from './app';
import { LoadingService } from './services/core/loading.service';

describe('App (shell)', () => {
  beforeEach(() => configurarModoSimulado());

  it('muestra cabecera institucional, banda demo y notificaciones', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.cabecera__ie')?.textContent).toContain('Micaela Bastidas Puyucahua');
    expect(html.querySelector('.banda-demo')).not.toBeNull();
    expect(html.querySelectorAll('.toast')).toHaveLength(1);
    html.querySelector<HTMLButtonElement>('.toast button')?.click();
    await fixture.whenStable();
    expect(html.querySelectorAll('.toast')).toHaveLength(0);
  });

  it('muestra el usuario, el spinner y permite cerrar sesión', async () => {
    iniciarSesion('DOCENTE');
    TestBed.inject(LoadingService).iniciar();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const html = fixture.nativeElement as HTMLElement;
    expect(html.querySelector('.cabecera__rol')?.textContent).toContain('Docente');
    expect(html.querySelector('.spinner')).not.toBeNull();
    html.querySelector<HTMLButtonElement>('.cabecera__usuario button')?.click();
    await fixture.whenStable();
    expect(html.querySelector('.cabecera__usuario')).toBeNull();
  });
});
