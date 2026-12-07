import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { LoginRequest, RegisterRequest, TokenResponse, UserResponse } from '../models/auth.models';

interface JwtPayload {
  sub?: string;
  exp?: number;
  roles?: string[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'spring-course.access-token';
  private readonly tokenState = signal<string | null>(this.readStoredToken());

  readonly isAuthenticated = computed(() => this.isTokenValid(this.tokenState()));
  readonly username = computed(() => this.decodePayload(this.tokenState())?.sub ?? null);
  readonly roles = computed(() => this.decodePayload(this.tokenState())?.roles ?? []);

  constructor(private readonly http: HttpClient) {}

  login(request: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>('/api/auth/login', request).pipe(
      tap(response => this.saveToken(response.accessToken))
    );
  }

  register(request: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>('/api/auth/register', request);
  }

  getAccessToken(): string | null {
    const token = this.tokenState();
    if (!this.isTokenValid(token)) {
      this.clearSession();
      return null;
    }
    return token;
  }

  logout(): void {
    this.clearSession();
  }

  private saveToken(token: string): void {
    sessionStorage.setItem(this.storageKey, token);
    this.tokenState.set(token);
  }

  private clearSession(): void {
    sessionStorage.removeItem(this.storageKey);
    this.tokenState.set(null);
  }

  private readStoredToken(): string | null {
    return sessionStorage.getItem(this.storageKey);
  }

  private isTokenValid(token: string | null): boolean {
    if (!token) return false;
    const payload = this.decodePayload(token);
    return typeof payload?.exp === 'number' && payload.exp * 1000 > Date.now();
  }

  private decodePayload(token: string | null): JwtPayload | null {
    if (!token) return null;
    try {
      const encodedPayload = token.split('.')[1];
      if (!encodedPayload) return null;
      const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
      return JSON.parse(decoded) as JwtPayload;
    } catch {
      return null;
    }
  }
}
