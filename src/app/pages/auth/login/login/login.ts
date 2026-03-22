import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../core/services/auth';
import { catchError, finalize, of } from 'rxjs';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule
  ],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements OnInit {

  loginForm: FormGroup;
  isLoading   = signal(false);
  showPassword = signal(false);
  errorMessage = signal<string | null>(null);

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.loginForm = this.fb.group({
      email:      ['', [Validators.required, Validators.email]],
      password:   ['', [Validators.required, Validators.minLength(8)]],
      rememberMe: [false],
    });
  }


  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set(null);
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password)
    .pipe(
      finalize(()=>{
        this.isLoading.set(false);
      }),
      catchError((err)=>{
        this.errorMessage.set(err.message || "Unable to login at this moment");
        return of([]);
      })
    )
    .subscribe((resp:any)=>{
      if(resp.success){
        this.router.navigate(['/dashboard']);
      }
    }
    );
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  isFieldInvalid(field: string): boolean {
    const control = this.loginForm.get(field);
    return !!(control?.invalid && (control.dirty || control.touched));
  }

  getFieldError(field: string): string {
    const control = this.loginForm.get(field);
    if (!control?.errors) return '';
    if (control.errors['required'])    return `${field.charAt(0).toUpperCase() + field.slice(1)} is required.`;
    if (control.errors['email'])       return 'Please enter a valid email address.';
    if (control.errors['minlength'])   return `Password must be at least ${control.errors['minlength'].requiredLength} characters.`;
    return 'Invalid value.';
  }
}
