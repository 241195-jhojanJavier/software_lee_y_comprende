import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { LecturasCrudFacade } from '../../facades/lecturas-crud.facade';
import { RevisionCriticaFacade } from '../../facades/revision-critica.facade';
import { SeguimientoFacade } from '../../facades/seguimiento.facade';
import { LecturasPanel } from './lecturas-panel/lecturas.panel';
import { RevisionPanel } from './revision-panel/revision.panel';
import { SeguimientoPanel } from './seguimiento-panel/seguimiento.panel';

export type PestanaDocente = 'seguimiento' | 'revision' | 'lecturas';

@Component({
  selector: 'app-docente-reportes-view',
  imports: [LecturasPanel, RevisionPanel, SeguimientoPanel],
  providers: [LecturasCrudFacade, RevisionCriticaFacade, SeguimientoFacade],
  templateUrl: './docente-reportes.view.html',
  styleUrl: './docente-reportes.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocenteReportesView implements OnInit {
  private readonly lecturas = inject(LecturasCrudFacade);
  private readonly seguimiento = inject(SeguimientoFacade);
  protected readonly revision = inject(RevisionCriticaFacade);
  protected readonly pestana = signal<PestanaDocente>('seguimiento');

  ngOnInit(): void {
    this.seguimiento.cargar();
    this.revision.cargar();
    this.lecturas.cargar();
  }

  protected abrir(pestana: PestanaDocente): void {
    this.pestana.set(pestana);
    if (pestana === 'seguimiento') {
      this.seguimiento.cargar();
    }
  }
}
