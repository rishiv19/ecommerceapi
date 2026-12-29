import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpTestingController: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    installStorageMock();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    authService.saveLoginData({
      token: createToken(Math.floor(Date.now() / 1000) + 3600),
      user: { role: 'Customer' }
    });
  });

  afterEach(() => {
    httpTestingController.verify();
    authService.logout();
    vi.unstubAllGlobals();
  });

  it('attaches the token only to requests under the configured API path', () => {
    httpClient.get('https://localhost:7253/api/products').subscribe();
    httpClient.get('https://example.com/api/products').subscribe();

    const apiRequest = httpTestingController.expectOne(
      'https://localhost:7253/api/products'
    );
    expect(apiRequest.request.headers.get('Authorization')).toMatch(/^Bearer /);
    apiRequest.flush([]);

    const externalRequest = httpTestingController.expectOne(
      'https://example.com/api/products'
    );
    expect(externalRequest.request.headers.has('Authorization')).toBe(false);
    externalRequest.flush([]);
  });

  it('clears expired sessions on 401 and leaves the session intact on 403', () => {
    httpClient.get('https://localhost:7253/api/orders').subscribe({
      error: () => undefined
    });
    const forbiddenRequest = httpTestingController.expectOne(
      'https://localhost:7253/api/orders'
    );
    forbiddenRequest.flush({}, { status: 403, statusText: 'Forbidden' });
    expect(authService.isLoggedIn()).toBe(true);

    httpClient.get('https://localhost:7253/api/orders').subscribe({
      error: () => undefined
    });
    const unauthorizedRequest = httpTestingController.expectOne(
      'https://localhost:7253/api/orders'
    );
    unauthorizedRequest.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authService.isLoggedIn()).toBe(false);
  });
});

function createToken(expiration: number): string {
  const encode = (value: string): string =>
    btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode('{"alg":"none"}')}.${encode(JSON.stringify({ exp: expiration }))}.signature`;
}

function installStorageMock(): void {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value))
  };
  vi.stubGlobal('localStorage', storage);
}
