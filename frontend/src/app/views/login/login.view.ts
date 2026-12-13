import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { LoginFacade } from '../../facades/login.facade';

@Component({
  selector: 'app-login-view',
  imports: [ReactiveFormsModule],
  providers: [LoginFacade],
  templateUrl: './login.view.html',
  styleUrl: './login.view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginView implements OnInit {
  protected readonly facade = inject(LoginFacade);

  ngOnInit(): void {
    this.facade.iniciar();
  }
}
