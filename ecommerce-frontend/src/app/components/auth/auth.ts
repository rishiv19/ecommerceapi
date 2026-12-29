import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';

import { AuthService } from '../../services/auth.service';
import { getApiErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-auth',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css'
})
export class AuthComponent {
  private readonly authService = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  isLogin = true;
  message = '';
  messageType: 'success' | 'error' = 'success';
  isSubmitting = false;

  loginData = {
    email: '',
    password: ''
  };

  registerData = {
    fullName: '',
    email: '',
    password: ''
  };

  switchMode(): void {
    this.isLogin = !this.isLogin;
    this.message = '';
    this.loginData.password = '';
    this.registerData.password = '';
  }

  submit(form: NgForm): void {
    if (form.invalid || this.isSubmitting) {
      form.control.markAllAsTouched();
      return;
    }

    this.message = '';
    this.isSubmitting = true;

    if (this.isLogin) {
      this.authService.login({
        ...this.loginData,
        email: this.loginData.email.trim()
      }).subscribe({
        next: (response) => {
          this.isSubmitting = false;
          if (!this.authService.saveLoginData(response)) {
            this.message = 'The server returned an invalid login response.';
            this.messageType = 'error';
          } else {
            this.message = 'Login successful!';
            this.messageType = 'success';
          }
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          this.message =
            error instanceof HttpErrorResponse && error.status === 401
              ? 'Email or password is incorrect.'
              : getApiErrorMessage(error, 'Login failed. Please try again.');
          this.messageType = 'error';
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    } else {
      this.authService.register({
        ...this.registerData,
        fullName: this.registerData.fullName.trim(),
        email: this.registerData.email.trim()
      }).subscribe({
        next: (response) => {
          this.message =
            response?.message || 'Registration successful. Please sign in.';
          this.messageType = 'success';
          this.loginData.email = this.registerData.email.trim();
          this.registerData.password = '';
          this.isLogin = true;
          this.isSubmitting = false;
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          this.message = getApiErrorMessage(
            error,
            'Registration failed. Please check your details and try again.'
          );
          this.messageType = 'error';
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }
      });
    }
  }
}
