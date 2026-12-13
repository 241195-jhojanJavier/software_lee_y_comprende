import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { AdminFacade, FiltroRol } from '../../facades/admin.facade';

@Component({
  selector: 'app-admin-view',
  imports: [ReactiveFormsModule],
  providers: [AdminFacade],
  templateUrl: './admin.view.html',
  styleUrl: './admin.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'facade.cancelarRestablecer()' },
})
export class AdminView implements OnInit {
  protected readonly facade = inject(AdminFacade);
  protected readonly roles: { valor: FiltroRol; etiqueta: string }[] = [
    { valor: '', etiqueta: 'Todos' },
    { valor: 'ESTUDIANTE', etiqueta: 'Estudiantes' },
    { valor: 'DOCENTE', etiqueta: 'Docentes' },
    { valor: 'ADMINISTRADOR', etiqueta: 'Administradores' },
  ];

  ngOnInit(): void {
    this.facade.cargar();
  }

  protected buscar(evento: Event): void {
    this.facade.busqueda.set((evento.target as HTMLInputElement).value);
  }
}
