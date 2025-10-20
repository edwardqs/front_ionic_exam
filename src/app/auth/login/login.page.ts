import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon, IonToast } from '@ionic/angular/standalone';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { logInOutline, personOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon, IonToast]
})
export class LoginPage implements OnInit {
  credentials = {
    email: '',
    password: ''
  };
  
  loading = false;
  errorMessage = '';
  showToastMessage = false;
  toastMessage = '';
  toastColor = 'success';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ logInOutline, personOutline });
  }

  ngOnInit() {
    // Redirect if already authenticated
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/tabs/home']);
    }
  }

  async login() {
    if (!this.credentials.email || !this.credentials.password) {
      this.showToast('Por favor, completa todos los campos', 'warning');
      return;
    }

    this.loading = true;
    try {
      const response = await firstValueFrom(this.authService.login(this.credentials));
      if (response?.success) {
        this.showToast('Inicio de sesión exitoso', 'success');
        // Redirect based on user role
        if (response.data.user.role === 'admin') {
          this.router.navigate(['/tabs/products']);
        } else {
          this.router.navigate(['/products/catalog']);
        }
      } else {
        this.showToast(response?.message || 'Error en el inicio de sesión', 'danger');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      if (error.status === 401) {
        this.showToast('Credenciales incorrectas', 'danger');
      } else if (error.status === 422) {
        this.showToast('Datos de entrada inválidos', 'danger');
      } else {
        this.showToast('Error de conexión. Intenta nuevamente.', 'danger');
      }
    } finally {
      this.loading = false;
    }
  }

  goToRegister() {
    this.router.navigate(['/register']);
  }

  showToast(message: string, color: string = 'success') {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToastMessage = true;
  }

  dismissToast() {
    this.showToastMessage = false;
  }
}
