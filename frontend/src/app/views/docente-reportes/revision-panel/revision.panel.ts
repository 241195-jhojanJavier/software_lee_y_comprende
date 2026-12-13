import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RevisionCriticaFacade } from '../../../facades/revision-critica.facade';

@Component({
  selector: 'app-revision-panel',
  imports: [ReactiveFormsModule],
  templateUrl: './revision.panel.html',
  styleUrl: './revision.panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevisionPanel {
  protected readonly facade = inject(RevisionCriticaFacade);
}
