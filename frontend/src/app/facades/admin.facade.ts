import { Injectable, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { AdminService } from '../services/admin.service';
import { NotificacionService } from '../services/core/notificacion.service';
import { SesionService } from '../services/core/sesion.service';
import {
  ETIQUETA_ROL,
  GRADOS,
  Grado,
  ResumenSistema,
  Rol,
  UsuarioSistema,
} from '../services/models/dominio.model';
import { MIN_CONTRASENA, contrasenasIguales } from './login.facade';
import { mensajeDeError } from './utils/reglas.utils';

export type FiltroRol = Rol | '';

function contrasenaValidadores() {
  return [Validators.required, Validators.minLength(MIN_CONTRASENA), Validators.maxLength(72)];
}

@Injectable()
export class AdminFacade {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly admin = inject(AdminService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly sesion = inject(SesionService);

  readonly etiquetaRol = ETIQUETA_ROL;
  readonly grados = GRADOS;
  readonly minContrasena = MIN_CONTRASENA;
  readonly resumen = signal<ResumenSistema | null>(null);
  readonly usuarios = signal<UsuarioSistema[]>([]);
  readonly filtroRol = signal<FiltroRol>('');
  readonly busqueda = signal('');
  /** Usuario al que se le está restableciendo la contraseña. */
  readonly editando = signal<UsuarioSistema | null>(null);
  readonly mostrarNuevoDocente = signal(false);
  readonly cargandoUsuarios = signal(true);

  /** Cantidad de cuentas por rol, para las pestañas de filtro. */
  readonly conteoPorRol = computed<Record<FiltroRol, number>>(() => {
    const lista = this.usuarios();
    return {
      '': lista.length,
      ESTUDIANTE: lista.filter((u) => u.rol === 'ESTUDIANTE').length,
      DOCENTE: lista.filter((u) => u.rol === 'DOCENTE').length,
      ADMINISTRADOR: lista.filter((u) => u.rol === 'ADMINISTRADOR').length,
    };
  });

  readonly hayFiltros = computed(() => this.filtroRol() !== '' || this.busqueda().trim() !== '');

  readonly filas = computed(() => {
    const rol = this.filtroRol();
    const texto = this.busqueda().trim().toLowerCase();
    return this.usuarios().filter(
      (u) =>
        (!rol || u.rol === rol) &&
        (!texto || u.nombre.toLowerCase().includes(texto) || u.usuario.toLowerCase().includes(texto)),
    );
  });

  readonly maxPorGrado = computed(() =>
    Math.max(1, ...(this.resumen()?.estudiantesPorGrado.map((g) => g.estudiantes) ?? [])),
  );

  readonly claveForm = this.fb.group(
    { contrasena: ['', contrasenaValidadores()], confirmar: ['', Validators.required] },
    { validators: contrasenasIguales },
  );

  readonly docenteForm = this.fb.group(
    {
      usuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
      nombres: ['', [Validators.required, Validators.maxLength(100)]],
      apellidos: ['', [Validators.required, Validators.maxLength(100)]],
      grado: [0 as Grado | 0, Validators.min(1)],
      contrasena: ['', contrasenaValidadores()],
      confirmar: ['', Validators.required],
    },
    { validators: contrasenasIguales },
  );

  cargar(): void {
    this.admin.resumen().subscribe({
      next: (r) => this.resumen.set(r),
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
    this.cargandoUsuarios.set(true);
    this.admin.usuarios().subscribe({
      next: (u) => {
        this.usuarios.set(u);
        this.cargandoUsuarios.set(false);
      },
      error: (e: unknown) => {
        this.cargandoUsuarios.set(false);
        this.notificaciones.error(mensajeDeError(e));
      },
    });
  }

  limpiarFiltros(): void {
    this.filtroRol.set('');
    this.busqueda.set('');
  }

  /** Iniciales para el avatar de la cuenta (máximo dos letras). */
  iniciales(nombre: string): string {
    return nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  }

  esUsuarioActual(usuario: UsuarioSistema): boolean {
    return usuario.id === this.sesion.sesion()?.usuarioId;
  }

  // ---------- Restablecer contraseña ----------
  abrirRestablecer(usuario: UsuarioSistema): void {
    this.editando.set(usuario);
    this.claveForm.reset();
  }

  cancelarRestablecer(): void {
    this.editando.set(null);
  }

  guardarContrasena(): void {
    const usuario = this.editando();
    if (!usuario) {
      return;
    }
    if (this.claveForm.invalid) {
      this.claveForm.markAllAsTouched();
      return;
    }
    this.admin.cambiarContrasena(usuario.id, this.claveForm.getRawValue().contrasena).subscribe({
      next: () => {
        this.notificaciones.exito(`Contraseña de ${usuario.nombre} actualizada.`);
        this.editando.set(null);
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  // ---------- Activar / desactivar ----------
  alternarEstado(usuario: UsuarioSistema): void {
    this.admin.cambiarEstado(usuario.id, !usuario.activo).subscribe({
      next: (actualizado) => {
        this.usuarios.update((lista) => lista.map((u) => (u.id === actualizado.id ? actualizado : u)));
        this.notificaciones.exito(
          `Cuenta de ${actualizado.nombre} ${actualizado.activo ? 'activada' : 'desactivada'}.`,
        );
        this.cargarResumen();
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  // ---------- Nuevo docente ----------
  alternarNuevoDocente(): void {
    this.mostrarNuevoDocente.update((v) => !v);
    this.docenteForm.reset();
  }

  crearDocente(): void {
    if (this.docenteForm.invalid) {
      this.docenteForm.markAllAsTouched();
      return;
    }
    const { usuario, nombres, apellidos, contrasena, grado } = this.docenteForm.getRawValue();
    this.admin.crearDocente({ usuario, nombres, apellidos, contrasena, grado: grado as Grado }).subscribe({
      next: (nuevo) => {
        this.usuarios.update((lista) => [...lista, nuevo]);
        this.notificaciones.exito(`Docente ${nuevo.nombre} creado.`);
        this.mostrarNuevoDocente.set(false);
        this.docenteForm.reset();
        this.cargarResumen();
      },
      error: (e: unknown) => this.notificaciones.error(mensajeDeError(e)),
    });
  }

  private cargarResumen(): void {
    this.admin.resumen().subscribe({ next: (r) => this.resumen.set(r), error: () => undefined });
  }
}
