import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { ResultadosFacade } from '../../facades/resultados.facade';

@Component({
  selector: 'app-resultados-view',
  providers: [ResultadosFacade],
  templateUrl: './resultados.view.html',
  styleUrl: './resultados.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResultadosView implements OnInit {
  protected readonly facade = inject(ResultadosFacade);
  readonly id = input.required<string>();

  ngOnInit(): void {
    this.facade.cargar(Number(this.id()));
  }
}
