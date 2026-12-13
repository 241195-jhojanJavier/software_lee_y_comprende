import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { EstudianteMenuFacade } from '../../facades/estudiante-menu.facade';

@Component({
  selector: 'app-estudiante-menu-view',
  imports: [ReactiveFormsModule],
  providers: [EstudianteMenuFacade],
  templateUrl: './estudiante-menu.view.html',
  styleUrl: './estudiante-menu.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstudianteMenuView implements OnInit {
  protected readonly facade = inject(EstudianteMenuFacade);

  ngOnInit(): void {
    this.facade.cargar();
  }
}
