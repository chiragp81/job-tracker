import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { API_URL } from '../api-url';
import { AuthStore } from './auth.store';

/**
 * Sends the session token with requests to the API, and only to the API.
 * If the API no longer accepts the token, the user is signed out.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const apiUrl = inject(API_URL);
  const auth = inject(AuthStore);
  const token = auth.token();
  if (!token || !apiUrl || !request.url.startsWith(`${apiUrl}/`)) {
    return next(request);
  }

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          auth.logout();
        }
      },
    }),
  );
};
