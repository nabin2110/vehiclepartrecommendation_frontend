// auth.resolver.ts
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth';
import { environment } from '../../environments/environment';

export const authResolver: ResolveFn<boolean> = () => {
  const http = inject(HttpClient);
  const authService = inject(AuthService);

  return http.get(`${environment.apiUrl}/auth/me`, { withCredentials: true }).pipe(
    map((resp: any) => {
      if (resp.success) {
        authService._currentUser.set(resp.data);
      }
      return true;
    }),
    catchError(() => of(false))
  );
};