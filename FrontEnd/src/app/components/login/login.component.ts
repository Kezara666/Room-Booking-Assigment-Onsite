import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { apiErrorMessage } from '../../api-error';
import { LoginRequest } from '../../models/auth.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="login-container">
      <div class="card">
        <div class="card-header text-center">
          <h3>Login</h3>
        </div>
        <div class="card-body">
          <form (ngSubmit)="onSubmit()" #loginForm="ngForm">
            <div class="mb-3">
              <label class="form-label">Username</label>
              <input type="text" class="form-control" [(ngModel)]="credentials.username" name="username" required>
            </div>
            <div class="mb-3">
              <label class="form-label">Password</label>
              <input type="password" class="form-control" [(ngModel)]="credentials.password" name="password" required>
            </div>
            <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
            <button type="submit" class="btn btn-primary w-100" [disabled]="loginForm.invalid || loading">
              <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>
              Login
            </button>
          </form>
          <div class="text-center mt-3">
            <small class="text-muted">
              Demo: admin / Admin123! | user / User123!
            </small>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #f5f5f5;
      padding: 20px;
    }
    .card {
      width: 100%;
      max-width: 400px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
  `]
})
export class LoginComponent implements OnInit {
  credentials: LoginRequest = { username: '', password: '' };
  error = '';
  loading = false;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit() {
    if (this.authService.isLoggedIn()) {
      this.router.navigate(['/bookings']);
    }
  }

  onSubmit() {
    this.error = '';
    this.loading = true;
    this.authService.login(this.credentials).subscribe({
      next: () => {
        this.router.navigate(['/bookings']);
      },
      error: (err: unknown) => {
        this.error = apiErrorMessage(err, 'Login failed');
        this.loading = false;
      }
    });
  }
}