import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
})
export class LoginComponent {
  private router = inject(Router);
  private http = inject(HttpClient);

  // TODO clear for production
  email = 'owner@turbovets.com';
  password = 'owner123';
  errorMessage = '';
  isLoading = false;

  onLogin() {
    this.errorMessage = '';
    this.isLoading = true;

    this.http
      .post<{ access_token: string }>(
        'http://localhost:3000/api/auth/login',
        { email: this.email, password: this.password },
      )
      .subscribe({
        next: (response) => {
          this.isLoading = false;
          localStorage.setItem('token', response.access_token);
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage =
            err.error?.message || 'Invalid credentials. Please try again.';
        },
      });
  }
}
