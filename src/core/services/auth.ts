import { computed, Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CryptoService } from './crypto-service';
import { catchError, Observable, switchMap, tap, throwError } from 'rxjs';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  public readonly baseURL = environment.apiUrl;
  private readonly APP_DEVICE_ID = "__app_device_id";
  public _currentUser = signal<any>(null);
  readonly currentUser  = this._currentUser.asReadonly();
  readonly isLoggedIn   = computed(() => this._currentUser() !== null);
  private csrfToken: string | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private http:HttpClient,
    private _cryptoService:CryptoService,
    private router:Router
  ){}
  

  getCsrfToken(): string | null {
    if (this.csrfToken) return this.csrfToken;
    const match = document.cookie
      .split('; ')
      .find(row => row.startsWith('XSRF-TOKEN='));
    return match ? decodeURIComponent(match.split('=')[1]) : null;
  }

  setCsrfToken(token: string): void {
    this.csrfToken = token;
  }

  getDeviceId():string{
    let deviceId = localStorage.getItem(this.APP_DEVICE_ID);
    if(!deviceId){
      deviceId = this._cryptoService.getDeviceId()
      localStorage.setItem(this.APP_DEVICE_ID, deviceId);
    }
    return deviceId;
  }

  private obtainChallengeId(email:string){
    const payload = {
      email,
      device_id:this.getDeviceId()
    }
    return this.http.post(this.baseURL+'/auth/initiate-login',payload,{
      withCredentials:true
    })
  }
  login(email:string,password:string){
    return this.obtainChallengeId(email).pipe(
      switchMap(
        async (challenge:any) =>{
          const deviceId = this.getDeviceId();
          const challengeResponse = await this._cryptoService.sha256(
          `${challenge.data.nonce}:${email.toLowerCase().trim()}:${deviceId}`
          );
          return { challenge, challengeResponse, deviceId };
        }
      ),
      switchMap(({ challenge, challengeResponse, deviceId }) =>
        this.http.post(`${this.baseURL}/auth/login`, {
          challenge_id:       challenge.data.challenge_id,
          challenge_response: challengeResponse,
          email:email.toLowerCase().trim(),
          password,
          device_id:deviceId,
        }, { withCredentials: true })
      ),
      tap((response:any) => {
        this._currentUser.set(response.user);
        if (response.csrf_token) {
          this.setCsrfToken(response.csrf_token);
        }
        // this.scheduleTokenRefresh(response.expires_in);
      }),
      catchError(this.handleError)
    )
  }

  private scheduleTokenRefresh(expiresInSeconds: number): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    const refreshIn = Math.max((expiresInSeconds - 60) * 1000, 5000);
    this.refreshTimer = setTimeout(() => {
      this.refreshToken().subscribe();
    }, refreshIn);
  }

  private handleError = (error: HttpErrorResponse): Observable<never> => {
    const message =
      error.error?.message ??
      (error.status === 0 ? 'Network error. Check your connection.' : 'An error occurred.');
    return throwError(() => new Error(message));
  };

   refreshToken(): Observable<{ expires_in: number }> {
    return this.http.post<{ expires_in: number; csrf_token?: string }>(
      `${this.baseURL}/auth/refresh`,
      {},
      { withCredentials: true }
    ).pipe(
      tap(res => {
        if (res.csrf_token) this.setCsrfToken(res.csrf_token);
        this.scheduleTokenRefresh(res.expires_in);
      }),
      catchError(err => {
        this.clearSession();
        this.router.navigate(['/login']);
        return throwError(() => err);
      })
    );
  }

  private clearSession(): void {
    if (this.refreshTimer) clearTimeout(this.refreshTimer);
    this.csrfToken = null;
    this._currentUser.set(null);
  }

  logout():Observable<any>{
    return this.http.post(
        `${environment.apiUrl}/auth/logout`,
        {},
        { withCredentials: true }
      )
  }

}
