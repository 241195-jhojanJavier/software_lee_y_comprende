import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { LecturasCrudFacade } from '../../../facades/lecturas-crud.facade';

@Component({
  selector: 'app-lecturas-panel',
  imports: [ReactiveFormsModule],
  templateUrl: './lecturas.panel.html',
  styleUrl: './lecturas.panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LecturasPanel {
  protected readonly facade = inject(LecturasCrudFacade);
  protected readonly arrastrando = signal(false);

  protected alElegir(input: HTMLInputElement): void {
    void this.facade.importarArchivo(input.files?.[0]);
    input.value = '';
  }

  protected alArrastrar(evento: DragEvent, encima: boolean): void {
    evento.preventDefault();
    this.arrastrando.set(encima);
  }

  protected alSoltar(evento: DragEvent): void {
    evento.preventDefault();
    this.arrastrando.set(false);
    void this.facade.importarArchivo(evento.dataTransfer?.files[0]);
  }
}
