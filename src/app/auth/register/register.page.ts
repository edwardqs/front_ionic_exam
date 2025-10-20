import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon } from '@ionic/angular/standalone';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { personAddOutline, logInOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon]
})
export class RegisterPage implements OnInit {
  userData = {
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
    phone: '',
    address: '',
    role: 'customer'
  };
  
  loading = false;
  errorMessage = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ personAddOutline, logInOutline });
  }

  ngOnInit() {
    // Redirect if already authenticated
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/tabs/home']);
    }
  }

  validateForm(): boolean {
    if (!this.userData.name || !this.userData.email || !this.userData.password || !this.userData.password_confirmation) {
      this.errorMessage = 'Por favor, completa todos los campos obligatorios';
      return false;
    }

    if (this.userData.password !== this.userData.password_confirmation) {
      this.errorMessage = 'Las contraseñas no coinciden';
      return false;
    }

    if (this.userData.password.length < 8) {
      this.errorMessage = 'La contraseña debe tener al menos 8 caracteres';
      return false;
    }

    return true;
  }

  showToast(message: string, color: string) {
    this.errorMessage = message;
  }

  async register() {
    if (!this.validateForm()) {
      return;
    }

    this.loading = true;
    try {
      const response = await firstValueFrom(this.authService.register(this.userData));
      if (response?.success) {
        this.showToast('Registro exitoso. Puedes iniciar sesión ahora.', 'success');
        setTimeout(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      } else {
        this.showToast(response?.message || 'Error en el registro', 'danger');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      if (error.status === 422) {
        // Validation errors
        if (error.error?.errors) {
          const errors = Object.values(error.error.errors).flat();
          this.showToast(errors.join(', '), 'danger');
        } else {
          this.showToast('Datos de entrada inválidos', 'danger');
        }
      } else {
        this.showToast('Error de conexión. Intenta nuevamente.', 'danger');
      }
    } finally {
      this.loading = false;
    }
  }

  async onRegister() {
    await this.register();
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}
