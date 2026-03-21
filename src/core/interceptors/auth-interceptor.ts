import {
  HttpInterceptorFn, HttpRequest, HttpHandlerFn,
  HttpErrorResponse, HttpEvent
} from '@angular/common/http';
import { inject }      from '@angular/core';
import { Router }      from '@angular/router';
import { HttpClient }  from '@angular/common/http';
import { environment } from 'environments/environment';
import { AuthService } from 'core/services/auth';
import {
  Observable, throwError, BehaviorSubject,
  filter, take, switchMap, catchError, finalize
} from 'rxjs';

const SKIP_REFRESH_URLS = [
  `${environment.apiUrl}/auth/login`,
  `${environment.apiUrl}/auth/refresh`,
  `${environment.apiUrl}/auth/me`,
  `${environment.apiUrl}/auth/logout`,
  `${environment.sanctumUrl}/sanctum/csrf-cookie`,
];

let isRefreshing   = false;
let refreshFailed  = false;
let refreshToken$  = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router      = inject(Router);
  const authService = inject(AuthService);
  const http        = inject(HttpClient);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {

      if (error.status !== 401) {
        return throwError(() => error);
      }

      if (SKIP_REFRESH_URLS.some(url => req.url.includes(url))) {
        forceLogout(authService, router, http);
        return throwError(() => error);
      }

      // Refresh already failed — don't queue, just throw
      if (refreshFailed) {
        return throwError(() => error);
      }

      // Already refreshing — queue this request
      if (isRefreshing) {
        return waitForRefresh(req, next);
      }

      return handleRefresh(req, next, http, authService, router);
    })
  );
};

function handleRefresh(
  req:         HttpRequest<unknown>,
  next:        HttpHandlerFn,
  http:        HttpClient,
  authService: AuthService,
  router:      Router
): Observable<HttpEvent<unknown>> {

  isRefreshing  = true;
  refreshFailed = false;
  refreshToken$.next(null);

  return http.post(
    `${environment.apiUrl}/auth/refresh`,
    {},
    { withCredentials: true }
  ).pipe(

    switchMap((resp: any) => {
      refreshToken$.next(resp.data?.access_token ?? 'refreshed');

      if (resp.data?.user) {
        authService._currentUser.set(resp.data.user);
      }

      return next(req);
    }),

    catchError((refreshError) => {
      refreshFailed = true;
      refreshToken$.next('failed');

      forceLogout(authService, router, http);
      return throwError(() => refreshError);
    }),

    finalize(() => {
      isRefreshing = false;
    })
  );
}

function waitForRefresh(
  req:  HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> {
  return refreshToken$.pipe(
    filter(token => token !== null),
    take(1),
    switchMap((token) => {
      if (token === 'failed') {
        return throwError(() => new Error('Refresh failed, request cancelled'));
      }
      return next(req);
    })
  );
}

function forceLogout(
  authService: AuthService,
  router:      Router,
  http:        HttpClient
): void {
  authService.logout().pipe(
    finalize(() => {
      // Reset all state
      isRefreshing   = false;
      refreshFailed  = false;
      refreshToken$  = new BehaviorSubject<string | null>(null);

      authService._currentUser.set(null);
      router.navigate(['/login']);
    })
  ).subscribe();
}