import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AuthUser,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegistrationResponse
} from '../models/auth';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'https://localhost:7253/api/auth';
  private readonly tokenState = signal<string | null>(null);
  private readonly userState = signal<AuthUser | null>(null);

  constructor(private readonly http: HttpClient) {
    this.restoreSession();
  }

  register(data: RegisterRequest): Observable<RegistrationResponse> {
    return this.http.post<RegistrationResponse>(`${this.apiUrl}/register`, data);
  }

  login(data: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, data);
  }

  saveLoginData(response: unknown): boolean {
    if (!this.isRecord(response)) {
      this.logout();
      return false;
    }

    const token = response['token'];
    const user = response['user'];
    if (
      typeof token !== 'string' ||
      !this.isAuthUser(user) ||
      this.isTokenExpired(token)
    ) {
      this.logout();
      return false;
    }

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    this.tokenState.set(token);
    this.userState.set(user);
    return true;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.tokenState.set(null);
    this.userState.set(null);
  }

  getToken(): string | null {
    const token = this.tokenState();
    if (token && this.isTokenExpired(token)) {
      this.logout();
      return null;
    }
    return token;
  }

  getUser(): AuthUser | null {
    return this.getToken() ? this.userState() : null;
  }

  isLoggedIn(): boolean {
    return this.getToken() !== null && this.userState() !== null;
  }

  private restoreSession(): void {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (!token || !storedUser || this.isTokenExpired(token)) {
      this.logout();
      return;
    }

    try {
      const user: unknown = JSON.parse(storedUser);
      if (!this.isAuthUser(user)) {
        this.logout();
        return;
      }

      this.tokenState.set(token);
      this.userState.set(user);
    } catch {
      this.logout();
    }
  }

  private isTokenExpired(token: string): boolean {
    const segments = token.split('.');
    if (segments.length !== 3 || !segments[1]) {
      return true;
    }

    try {
      const base64Payload = segments[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/')
        .padEnd(Math.ceil(segments[1].length / 4) * 4, '=');
      const payload: unknown = JSON.parse(atob(base64Payload));
      if (!this.isRecord(payload)) {
        return true;
      }

      const expiration = payload['exp'];
      return typeof expiration === 'number' && expiration * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  private isAuthUser(value: unknown): value is AuthUser {
    if (!this.isRecord(value)) {
      return false;
    }

    return (
      (!('fullName' in value) || typeof value['fullName'] === 'string') &&
      (!('email' in value) || typeof value['email'] === 'string') &&
      typeof value['role'] === 'string' &&
      value['role'].trim().length > 0
    );
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}