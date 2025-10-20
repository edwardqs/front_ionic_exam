import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon, IonToast } from '@ionic/angular/standalone';
import { ApiService, User } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { personOutline, saveOutline, logOutOutline, keyOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonButton, IonSpinner, IonText, IonIcon, IonToast, CommonModule, FormsModule]
})
export class ProfilePage implements OnInit {
  user: User | null = null;
  originalUser: User | null = null;
  profileData = {
    name: '',
    email: '',
    phone: '',
    address: ''
  };
  
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  showToastMessage = false;

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ personOutline, saveOutline, logOutOutline, keyOutline });
  }

  ngOnInit() {
    // Verificar autenticación
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }
    
    this.loadProfile();
  }

  async loadProfile() {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getProfile());
      if (response?.success) {
        this.user = { ...response.data };
        this.originalUser = { ...response.data };
        this.profileData = {
          name: this.user.name || '',
          email: this.user.email || '',
          phone: this.user.phone || '',
          address: this.user.address || ''
        };
      } else {
        this.showToast('Error al cargar el perfil', 'danger');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      this.showToast('Error al cargar el perfil', 'danger');
    } finally {
      this.loading = false;
    }
  }

  async updateProfile() {
    if (!this.validateForm()) {
      return;
    }

    this.saving = true;
    try {
      const updateData = {
        name: this.profileData.name,
        email: this.profileData.email,
        phone: this.profileData.phone,
        address: this.profileData.address
      };

      const response = await firstValueFrom(this.apiService.updateProfile(updateData));
      if (response?.success) {
        this.showToast('Perfil actualizado exitosamente', 'success');
        this.user = { ...response.data };
        this.originalUser = { ...response.data };
        // Update the user data in auth service
        this.authService.updateCurrentUser(response.data);
      } else {
        this.showToast(response?.message || 'Error al actualizar el perfil', 'danger');
      }
    } catch (error: any) {
      console.error('Profile update error:', error);
      if (error.status === 422) {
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
      this.saving = false;
    }
  }

  async logout() {
    try {
      await firstValueFrom(this.authService.logout());
      this.router.navigate(['/auth/login']);
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, redirect to login
      this.router.navigate(['/auth/login']);
    }
  }

  getUserRole(): string {
    return this.user?.role === 'admin' ? 'Administrador' : 'Cliente';
  }

  validateForm(): boolean {
    if (!this.profileData.name.trim()) {
      this.showToast('El nombre es obligatorio', 'danger');
      return false;
    }
    return true;
  }

  showToast(message: string, color: string) {
    this.successMessage = message;
    this.showToastMessage = true;
  }

  onToastDismiss() {
    this.showToastMessage = false;
    this.successMessage = '';
  }
}
