import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { toUiError } from '../../core/utils/http-error';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="auth-page">
      <section class="auth-card">
        <a class="brand brand-auth" routerLink="/login" aria-label="Spring Course home">
          <span class="brand-mark">SC</span>
          <span><strong>Spring Course</strong><small>Product Hub</small></span>
        </a>
        <div class="auth-heading">
          <span class="eyebrow">AREA RISERVATA</span>
          <h1>Bentornato.</h1>
          <p>Accedi per gestire il catalogo prodotti.</p>
        </div>
        @if (expired()) {
          <div class="alert alert-info">La sessione è scaduta. Accedi nuovamente.</div>
        }
        @if (error()) {
          <div class="alert alert-error" role="alert">{{ error() }}</div>
        }
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label for="username">Username</label>
          <input id="username" type="text" formControlName="username" autocomplete="username" placeholder="es. mario.rossi">
          @if (form.controls.username.touched && form.controls.username.invalid) {
            <small class="field-error">Inserisci lo username.</small>
          }
          <label for="password">Password</label>
          <input id="password" type="password" formControlName="password" autocomplete="current-password" placeholder="La tua password">
          @if (form.controls.password.touched && form.controls.password.invalid) {
            <small class="field-error">Inserisci la password.</small>
          }
          <button class="button button-primary button-full" type="submit" [disabled]="busy()">
            {{ busy() ? 'Accesso in corso…' : 'Accedi' }}
            <span aria-hidden="true">→</span>
          </button>
        </form>
        <p class="auth-switch">Non hai un account? <a routerLink="/register">Registrati</a></p>
        <div class="auth-footnote">Frontend Angular · Backend Spring Boot</div>
      </section>
      <aside class="auth-aside">
        <div class="aside-orb orb-one"></div><div class="aside-orb orb-two"></div>
        <div class="aside-content">
          <span class="eyebrow eyebrow-light">SPRING COURSE / LAB</span>
          <h2>Un unico posto per il tuo catalogo.</h2>
          <p>Un'applicazione didattica per esplorare Angular, REST API, autenticazione JWT e gestione dei dati.</p>
          <div class="aside-tags"><span>Angular</span><span>Spring Boot</span><span>JWT</span><span>REST</span></div>
        </div>
        <span class="aside-version">LEARNING PROJECT · 01</span>
      </aside>
    </main>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly expired = signal(this.route.snapshot.queryParamMap.get('expired') === 'true');
  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]]
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.busy.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl('/products'),
      error: error => {
        this.error.set(toUiError(error, 'Accesso non riuscito. Controlla le credenziali.'));
        this.busy.set(false);
      }
    });
  }
}
