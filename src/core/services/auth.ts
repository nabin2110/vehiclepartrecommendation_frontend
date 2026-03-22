import { computed, Injectable, signal } from '@angular/core';
import { environment }                   from '../../environments/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CryptoService }                 from './crypto-service';
import {
  catchError, firstValueFrom,
  Observable, switchMap, tap, throwError
} from 'rxjs';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthService {

  // ── Config ────────────────────────────────────────────────
  public  readonly baseURL        = environment.apiUrl;
  private readonly APP_DEVICE_ID  = '__app_device_id';

  // ── State ─────────────────────────────────────────────────
  _currentUser        = signal<any>(null);
  readonly currentUser = this._currentUser.asReadonly();
  readonly isLoggedIn  = computed(() => this._currentUser() !== null);

  // ── Internal flags ────────────────────────────────────────
  private _checked      = false;   // has checkAuth() been called?
  private _loggingOut   = false;   // prevents double logout
  private csrfToken:    string | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private http:           HttpClient,
    private _cryptoService: CryptoService,
    private router:         Router
  ) {}


  async checkAuth(): Promise<void> {
    if (this._checked) return;

    this._checked = true;

    try {

      const resp: any = await firstValueFrom(
        this.http.get(
          `${this.baseURL}/auth/me`,
         { withCredentials: true }
        )
      );

      if (resp?.data) {
        this._currentUser.set(resp.data);
      }
      
    } catch {
      this._currentUser.set(null);
    }
  }


  getCsrfToken(): string | null {
    if (this.csrfToken) return this.csrfToken;

    const match = document.cookie
      .split('; ')
      .find(row => row.startsWith('XSRF-TOKEN='));

    return match
      ? decodeURIComponent(match.split('=')[1])
      : null;
  }

  setCsrfToken(token: string): void {
    this.csrfToken = token;
  }

  getDeviceId(): string {
    let deviceId = localStorage.getItem(this.APP_DEVICE_ID);

    if (!deviceId) {
      deviceId = this._cryptoService.getDeviceId();
      localStorage.setItem(this.APP_DEVICE_ID, deviceId);
    }

    return deviceId;
  }

  login(email: string, password: string): Observable<any> {
    return this._obtainChallengeId(email).pipe(

      switchMap(async (challenge: any) => {
        const deviceId = this.getDeviceId();
        const challengeResponse = await this._cryptoService.sha256(
          `${challenge.data.nonce}:${email.toLowerCase().trim()}:${deviceId}`
        );
        return { challenge, challengeResponse, deviceId };
      }),

      switchMap(({ challenge, challengeResponse, deviceId }) =>
        this.http.post(
          `${this.baseURL}/auth/login`,
          {
            challenge_id:       challenge.data.challenge_id,
            challenge_response: challengeResponse,
            email:              email.toLowerCase().trim(),
            password,
            device_id:          deviceId,
          },
          { withCredentials: true }
        )
      ),

      tap((response: any) => {
        if (response?.user) {
          this._currentUser.set(response.user);
        }

        this._checked = true;

        if (response?.csrf_token) {
          this.setCsrfToken(response.csrf_token);
        }

        if (response?.expires_in) {
          this.scheduleTokenRefresh(response.expires_in);
        }
      }),

      catchError(this._handleError)
    );
  }

  refreshToken(): Observable<any> {
    return this.http.post<any>(
      `${this.baseURL}/auth/refresh`,
      {},
      { withCredentials: true }
    ).pipe(
      tap((resp: any) => {
        if (resp?.user) {
          this._currentUser.set(resp.user);
        }

        if (resp?.csrf_token) {
          this.setCsrfToken(resp.csrf_token);
        }

        if (resp?.expires_in) {
          this.scheduleTokenRefresh(resp.expires_in);
        }
      }),

      catchError(err => {
        this._clearSession();
        this.router.navigate(['/login']);
        return throwError(() => err);
      })
    );
  }


  scheduleTokenRefresh(expiresInSeconds: number): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    const refreshIn = Math.max((expiresInSeconds - 60) * 1000, 5000);

    this.refreshTimer = setTimeout(() => {
      this.refreshToken().subscribe({
        error: () => {
        }
      });
    }, refreshIn);
  }

  async logout(): Promise<void> {
    if (this._loggingOut) return;

    this._loggingOut = true;

    try {
      await firstValueFrom(
        this.http.post(
          `${this.baseURL}/auth/logout`,
          {},
          { withCredentials: true }
        )
      );
    } catch {
    } finally {
      this._loggingOut = false;
      this._clearSession();
      this.router.navigate(['/login']);
    }
  }

  private _obtainChallengeId(email: string): Observable<any> {
    return this.http.post(
      `${this.baseURL}/auth/initiate-login`,
      {
        email,
        device_id: this.getDeviceId()
      },
      { withCredentials: true }
    );
  }

  private _clearSession(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }

    this._checked  = false;
    this.csrfToken = null;
    this._currentUser.set(null);
  }

  private _handleError = (error: HttpErrorResponse): Observable<never> => {
    const message =
      error.error?.message ??
      (error.status === 0
        ? 'Network error. Check your connection.'
        : 'An error occurred.');

    return throwError(() => new Error(message));
  };
}