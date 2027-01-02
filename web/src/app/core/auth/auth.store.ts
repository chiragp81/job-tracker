import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api-url';

export interface AuthUser {
  id: string;
  email: string;
}

export interface Credentials {
  email: string;
  password: string;
}

interface Session {
  accessToken: string;
  user: AuthUser;
}

const STORAGE_KEY = 'job-tracker.session.v1';

/**
 * Who is signed in. The session is kept in this browser so a reload does not
 * sign the user out; the API rejects it once the token expires.
 */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(API_URL);
  private readonly session = signal<Session | null>(readSession());

  /** False when the app was built without an API: only demo mode is offered. */
  readonly available = this.apiUrl !== '';
  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.accessToken ?? null);

  register(credentials: Credentials): Promise<void> {
    return this.start('register', credentials);
  }

  login(credentials: Credentials): Promise<void> {
    return this.start('login', credentials);
  }

  logout(): void {
    this.session.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  private async start(path: 'register' | 'login', credentials: Credentials): Promise<void> {
    const session = await firstValueFrom(
      this.http.post<Session>(`${this.apiUrl}/auth/${path}`, credentials),
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }
}

function readSession(): Session | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return stored?.accessToken && stored.user?.email ? stored : null;
  } catch {
    return null;
  }
}
