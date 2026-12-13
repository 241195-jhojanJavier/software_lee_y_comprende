import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FichaEstudianteFacade } from '../../../facades/ficha-estudiante.facade';
import { SeguimientoFacade } from '../../../facades/seguimiento.facade';
import { FichaEstudiantePanel } from '../ficha-estudiante/ficha-estudiante.panel';

@Component({
  selector: 'app-seguimiento-panel',
  imports: [ReactiveFormsModule, LowerCasePipe, FichaEstudiantePanel],
  providers: [FichaEstudianteFacade],
  templateUrl: './seguimiento.panel.html',
  styleUrl: './seguimiento.panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeguimientoPanel {
  protected readonly facade = inject(SeguimientoFacade);
  protected readonly ficha = inject(FichaEstudianteFacade);
}
