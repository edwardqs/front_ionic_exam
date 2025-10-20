import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { ApiService, User, AuthResponse } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(private apiService: ApiService) {
    this.checkAuthStatus();
  }

  private checkAuthStatus(): void {
    const token = localStorage.getItem('auth_token');
    console.log('AuthService - checkAuthStatus - Token from localStorage:', token);
    if (token) {
      this.apiService.setToken(token);
      this.loadUserProfile();
    } else {
      console.log('AuthService - No token found in localStorage');
    }
  }

  private loadUserProfile(): void {
    console.log('AuthService - loadUserProfile - Attempting to load user profile');
    this.apiService.getProfile().subscribe({
      next: (response) => {
        console.log('AuthService - loadUserProfile - Profile response:', response);
        if (response.success) {
          this.currentUserSubject.next(response.data);
          this.isAuthenticatedSubject.next(true);
          console.log('AuthService - User authenticated successfully:', response.data);
        } else {
          console.log('AuthService - Profile request failed, logging out');
          this.logout();
        }
      },
      error: (error) => {
        console.error('AuthService - Profile request error:', error);
        this.logout();
      }
    });
  }

  register(userData: { name: string; email: string; password: string; password_confirmation: string; phone?: string; address?: string; role?: string }): Observable<AuthResponse> {
    return this.apiService.register(userData).pipe(
      tap(response => {
        if (response.success) {
          this.apiService.setToken(response.data.token);
          this.currentUserSubject.next(response.data.user);
          this.isAuthenticatedSubject.next(true);
        }
      })
    );
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    console.log('AuthService - login - Attempting login for:', credentials.email);
    return this.apiService.login(credentials).pipe(
      tap(response => {
        console.log('AuthService - login - Response:', response);
        if (response.success) {
          console.log('AuthService - login - Setting token and user data');
          this.apiService.setToken(response.data.token);
          this.currentUserSubject.next(response.data.user);
          this.isAuthenticatedSubject.next(true);
        }
      })
    );
  }

  logout(): Observable<any> {
    return this.apiService.logout().pipe(
      tap(() => {
        this.clearAuth();
      })
    );
  }

  clearAuth(): void {
    this.apiService.removeToken();
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    localStorage.removeItem('auth_token');
  }

  updateCurrentUser(user: User): void {
    this.currentUserSubject.next(user);
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAdmin(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'admin';
  }

  isCustomer(): boolean {
    const user = this.getCurrentUser();
    return user?.role === 'customer';
  }

  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }
}