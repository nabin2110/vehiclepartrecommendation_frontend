import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpErrorResponse,
  HttpEvent,
}                      from '@angular/common/http';
import { inject }      from '@angular/core';
import { Router }      from '@angular/router';
import { HttpClient }  from '@angular/common/http';
import { environment } from 'environments/environment';
import { AuthService } from 'core/services/auth';
import {
  Observable, throwError,
  BehaviorSubject, filter,
  take, switchMap,
  catchError, finalize
}                      from 'rxjs';

// ══════════════════════════════════════════════════════════
// SKIP LIST — these URLs never trigger a refresh attempt
// ══════════════════════════════════════════════════════════
const SKIP_REFRESH_URLS = [
  `${environment.apiUrl}/auth/initiate-login`, // challenge request
  `${environment.apiUrl}/auth/login`,          // login itself
  `${environment.apiUrl}/auth/refresh`,        // refresh itself
  `${environment.apiUrl}/auth/logout`,         // logout
  `${environment.sanctumUrl}/sanctum/csrf-cookie`,
];

// ══════════════════════════════════════════════════════════
// MODULE-LEVEL STATE
// Shared across all requests in the same session
// Resets handled inside the functions below
// ══════════════════════════════════════════════════════════
let isRefreshing  = false;
let refreshFailed = false;
let refreshToken$ = new BehaviorSubject<string | null>(null);

// ══════════════════════════════════════════════════════════
// INTERCEPTOR
// ══════════════════════════════════════════════════════════
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router      = inject(Router);
  const http        = inject(HttpClient);

  // Attach CSRF token to every mutating request
  req = attachCsrf(req, authService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {

      // Only handle 401s
      if (error.status !== 401) {
        return throwError(() => error);
      }

      // Skip list — just throw, no refresh
      if (isSkipped(req.url)) {
        return throwError(() => error);
      }

      // Previous refresh failed — don't retry
      if (refreshFailed) {
        return throwError(() => error);
      }

      // Refresh already in progress — queue this request
      if (isRefreshing) {
        return waitAndRetry(req, next);
      }

      // Start refresh flow
      return doRefresh(req, next, authService, router);
    })
  );
};

// ══════════════════════════════════════════════════════════
// ATTACH CSRF
// Adds X-XSRF-TOKEN header to POST/PUT/PATCH/DELETE
// Laravel validates this against the XSRF-TOKEN cookie
// ══════════════════════════════════════════════════════════
function attachCsrf(
  req:         HttpRequest<unknown>,
  authService: AuthService
): HttpRequest<unknown> {
  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];

  if (!mutatingMethods.includes(req.method)) {
    return req;
  }

  const csrf = authService.getCsrfToken();

  if (!csrf) return req;

  return req.clone({
    setHeaders: { 'X-XSRF-TOKEN': csrf }
  });
}

// ══════════════════════════════════════════════════════════
// IS SKIPPED
// ══════════════════════════════════════════════════════════
function isSkipped(url: string): boolean {
  return SKIP_REFRESH_URLS.some(skip => url.includes(skip));
}

// ══════════════════════════════════════════════════════════
// DO REFRESH
// Called when the first 401 is encountered
// ══════════════════════════════════════════════════════════
function doRefresh(
  req:         HttpRequest<unknown>,
  next:        HttpHandlerFn,
  authService: AuthService,
  router:      Router
): Observable<HttpEvent<unknown>> {

  isRefreshing  = true;
  refreshFailed = false;
  refreshToken$.next(null);   // block queued requests

  // Use authService.refreshToken() — single source of truth
  // It handles updating _currentUser, csrf, and timer internally
  return authService.refreshToken().pipe(

    switchMap(() => {
      // Refresh succeeded — unblock queue
      refreshToken$.next('refreshed');

      // Retry the original failed request
      // Re-attach CSRF since token may have changed
      const retryReq = attachCsrf(req, authService);
      return next(retryReq);
    }),

    catchError((refreshError) => {
      // Refresh failed — mark so queued requests don't retry
      refreshFailed = true;
      refreshToken$.next('failed');   // unblock queue with failure signal

      // authService.refreshToken() already called _clearSession()
      // and router.navigate(['/login']) internally
      // so nothing else needed here ✅

      return throwError(() => refreshError);
    }),

    finalize(() => {
      isRefreshing = false;   // always reset
    })
  );
}

// ══════════════════════════════════════════════════════════
// WAIT AND RETRY
// Called for requests that come in WHILE refresh is in progress
// They wait for refreshToken$ to emit then retry
// ══════════════════════════════════════════════════════════
function waitAndRetry(
  req:  HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
  return refreshToken$.pipe(
    filter(token  => token !== null),   // hold until refresh completes
    take(1),
    switchMap((token) => {

      // Refresh failed — drop this queued request
      if (token === 'failed') {
        return throwError(() => new Error('Refresh failed — request cancelled'));
      }

      // Refresh succeeded — retry queued request
      return next(req);
    })
  );
}