import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    installStorageMock();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        AuthService
      ]
    });
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
    vi.unstubAllGlobals();
  });

  it('stores valid login data and restores it from storage', () => {
    const token = createToken(Math.floor(Date.now() / 1000) + 3600);
    const user = { fullName: 'Customer One', email: 'customer@example.com', role: 'Customer' };

    expect(TestBed.inject(AuthService).saveLoginData({ token, user })).toBe(true);
    const restoredService = new AuthService(TestBed.inject(HttpClient));

    expect(restoredService.isLoggedIn()).toBe(true);
    expect(restoredService.getUser()).toEqual(user);
    expect(restoredService.getToken()).toBe(token);
  });

  it('clears expired and malformed tokens instead of restoring the session', () => {
    localStorage.setItem('token', createToken(Math.floor(Date.now() / 1000) - 1));
    localStorage.setItem('user', JSON.stringify({ role: 'Customer' }));

    const service = TestBed.inject(AuthService);

    expect(service.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();

    expect(service.saveLoginData({ token: 'invalid-token', user: { role: 'Customer' } })).toBe(false);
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
