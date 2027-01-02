import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../../core/auth/auth.store';

type Mode = 'login' | 'register';

/** What to tell the user when signing in or creating an account fails. */
export function authErrorMessage(error: unknown): string {
  const status = error instanceof HttpErrorResponse ? error.status : -1;
  switch (status) {
    case 0:
      return 'The server cannot be reached. It may be waking up: try again in a minute.';
    case 400:
      return 'Enter a valid email and a password of at least 8 characters.';
    case 401:
      return 'Wrong email or password.';
    case 409:
      return 'An account with this email already exists. Sign in instead.';
    case 429:
      return 'Too many attempts. Wait a minute and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

@Component({
  selector: 'app-account-page',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
})
export class AccountPage {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly mode = signal<Mode>('login');
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(128)]],
  });

  protected switchMode(): void {
    this.mode.update((mode) => (mode === 'login' ? 'register' : 'login'));
    this.error.set('');
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || this.busy()) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set('');
    try {
      const credentials = this.form.getRawValue();
      await (this.mode() === 'login'
        ? this.auth.login(credentials)
        : this.auth.register(credentials));
    } catch (error) {
      this.error.set(authErrorMessage(error));
      return;
    } finally {
      this.busy.set(false);
    }
    await this.router.navigateByUrl('/board');
  }

  protected async signOut(): Promise<void> {
    this.auth.logout();
    await this.router.navigateByUrl('/board');
  }
}
