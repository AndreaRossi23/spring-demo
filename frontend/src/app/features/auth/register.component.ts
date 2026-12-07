import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { toUiError } from '../../core/utils/http-error';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth-page auth-page-register">
      <section class="auth-card">
        <a class="brand brand-auth" routerLink="/login" aria-label="Spring Course home">
          <span class="brand-mark">SC</span>
          <span><strong>Spring Course</strong><small>Product Hub</small></span>
        </a>
        <div class="auth-heading">
          <span class="eyebrow">NUOVO ACCOUNT</span>
          <h1>Entra nel corso.</h1>
          <p>Crea un account utente per iniziare a usare il catalogo.</p>
        </div>
        @if (error()) { <div class="alert alert-error" role="alert">{{ error() }}</div> }
        @if (success()) { <div class="alert alert-success" role="status">{{ success() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="username">Username</label>
          <input id="username" type="text" formControlName="username" autocomplete="username" placeholder="Almeno 3 caratteri">
          @if (form.controls.username.touched && form.controls.username.invalid) {
            <small class="field-error">Lo username deve contenere almeno 3 caratteri.</small>
          }
          <label for="password">Password</label>
          <input id="password" type="password" formControlName="password" autocomplete="new-password" placeholder="Almeno 8 caratteri">
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <small class="field-error">La password deve contenere almeno 8 caratteri.</small>
          }
          <label for="confirmPassword">Conferma password</label>
          <input id="confirmPassword" type="password" formControlName="confirmPassword" autocomplete="new-password" placeholder="Ripeti la password">
          @if (form.controls.confirmPassword.touched && form.controls.confirmPassword.value !== form.controls.password.value) {
            <small class="field-error">Le password non coincidono.</small>
          }
          <button class="button button-primary button-full" type="submit" [disabled]="busy()">
            {{ busy() ? 'Registrazione…' : 'Crea account' }} <span aria-hidden="true">→</span>
          </button>
        </form>
        <p class="auth-switch">Hai già un account? <a routerLink="/login">Accedi</a></p>
        <div class="auth-footnote">La registrazione crea un utente con ruolo USER.</div>
      </section>
      <aside class="auth-aside">
        <div class="aside-orb orb-one"></div><div class="aside-orb orb-two"></div>
        <div class="aside-content">
          <span class="eyebrow eyebrow-light">IMPARA FACENDO</span>
          <h2>Dal form alla chiamata REST.</h2>
          <p>La registrazione mostra come collegare una form Angular validata a un endpoint Spring Boot.</p>
          <div class="aside-tags"><span>Reactive Forms</span><span>HttpClient</span><span>Validation</span></div>
        </div>
        <span class="aside-version">LEARNING PROJECT · 02</span>
      </aside>
    </main>
  `
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]]
  });

  submit(): void {
    this.error.set(null);
    this.success.set(null);
    if (this.form.invalid || this.form.controls.password.value !== this.form.controls.confirmPassword.value) {
      this.form.markAllAsTouched();
      if (this.form.controls.password.value !== this.form.controls.confirmPassword.value) {
        this.error.set('Le password inserite non coincidono.');
      }
      return;
    }

    const { username, password } = this.form.getRawValue();
    this.busy.set(true);
    this.auth.register({ username, password }).subscribe({
      next: () => {
        this.success.set('Account creato correttamente. Ora puoi effettuare il login.');
        this.busy.set(false);
        setTimeout(() => this.router.navigate(['/login'], { queryParams: { username } }), 900);
      },
      error: error => {
        this.error.set(toUiError(error, 'Registrazione non riuscita.'));
        this.busy.set(false);
      }
    });
  }
}
