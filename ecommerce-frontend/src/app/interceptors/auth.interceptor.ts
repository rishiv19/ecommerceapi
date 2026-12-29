import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';

const API_BASE_URL = 'https://localhost:7253/api';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();
  const apiUrl = new URL(API_BASE_URL);
  const requestUrl = new URL(req.url, apiUrl);
  const isApiRequest =
    requestUrl.origin === apiUrl.origin &&
    (requestUrl.pathname === apiUrl.pathname ||
      requestUrl.pathname.startsWith(`${apiUrl.pathname}/`));

  const request = token && isApiRequest
    ? req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    })
    : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        token
      ) {
        authService.logout();
      }

      return throwError(() => error);
    })
  );
};