import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FichaEstudianteFacade } from '../../../facades/ficha-estudiante.facade';

@Component({
  selector: 'app-ficha-estudiante-panel',
  templateUrl: './ficha-estudiante.panel.html',
  styleUrl: './ficha-estudiante.panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'facade.cerrar()' },
})
export class FichaEstudiantePanel {
  protected readonly facade = inject(FichaEstudianteFacade);
}
