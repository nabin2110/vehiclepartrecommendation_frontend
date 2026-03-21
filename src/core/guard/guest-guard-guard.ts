import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { catchError, map, of } from 'rxjs';

export const guestGuard: CanActivateFn = () => {
  const http = inject(HttpClient);
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService._currentUser()) {
    return router.createUrlTree(['/dashboard']);
  }

  return http.get(`${environment.apiUrl}/auth/me`, { withCredentials: true }).pipe(
    map((resp: any) => {
      if (resp.success) {
        authService._currentUser.set(resp.data);
        return router.createUrlTree(['/dashboard']);
      }
      return true;
    }),
    catchError(() => of(true))
  );
};