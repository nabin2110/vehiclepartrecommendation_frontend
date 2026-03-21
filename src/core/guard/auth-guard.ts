import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth';
import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export const authGuard: CanActivateFn = (route, state) => {
  const http = inject(HttpClient);
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService._currentUser()) {
    return true;
  }

  return http.get(`${environment.apiUrl}/auth/me`, { withCredentials: true }).pipe(
    map((resp: any) => {
      if (resp.success) {
        authService._currentUser.set(resp.data);
        return true;
      }
      return router.createUrlTree(['/login']);
    }),
    catchError(() => router.navigate(['/login']))
  );
};
