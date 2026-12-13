import { ChangeDetectionStrategy, Component, OnInit, effect, inject, input, untracked } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { LecturaEvaluacionFacade } from '../../facades/lectura-evaluacion.facade';
import { LecturaOralFacade } from '../../facades/lectura-oral.facade';

@Component({
  selector: 'app-lectura-evaluacion-view',
  imports: [ReactiveFormsModule],
  providers: [LecturaEvaluacionFacade, LecturaOralFacade],
  templateUrl: './lectura-evaluacion.view.html',
  styleUrl: './lectura-evaluacion.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LecturaEvaluacionView implements OnInit {
  protected readonly facade = inject(LecturaEvaluacionFacade);
  protected readonly oral = inject(LecturaOralFacade);
  readonly id = input.required<string>();

  constructor() {
    effect(() => {
      const lectura = this.facade.lectura();
      if (lectura) {
        untracked(() => this.oral.configurar(lectura));
      }
    });
  }

  ngOnInit(): void {
    this.facade.cargar(Number(this.id()));
  }
}
