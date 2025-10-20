import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons, IonToggle, IonTextarea, IonIcon, IonText } from '@ionic/angular/standalone';
import { ApiService, User } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { firstValueFrom } from 'rxjs';
import { addIcons } from 'ionicons';
import { 
  saveOutline, 
  arrowBackOutline,
  alertCircleOutline,
  warningOutline,
  personOutline,
  settingsOutline,
  informationCircleOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.page.html',
  styleUrls: ['./user-form.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonItem, IonLabel, IonInput, IonSelect, IonSelectOption, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons, IonToggle, IonTextarea, IonIcon, IonText, CommonModule, FormsModule],
})
export class UserFormPage implements OnInit {
  user: Partial<User> = {
    name: '',
    email: '',
    phone: '',
    address: '',
    role: 'customer',
    is_active: true
  };
  isEditing = false;
  loading = false;
  saving = false;
  showToast = false;
  toastMessage = '';
  toastColor = 'success';
  originalEmail = '';

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    addIcons({ 
      saveOutline, 
      arrowBackOutline,
      alertCircleOutline,
      warningOutline,
      personOutline,
      settingsOutline,
      informationCircleOutline
    });
  }

  async ngOnInit() {
    // Verificar autenticación y rol de admin
    if (!this.authService.isAuthenticated() || !this.authService.isAdmin()) {
      this.router.navigate(['/tabs/users']);
      return;
    }
    
    // Verificar si estamos editando un usuario
    const userId = this.route.snapshot.queryParams['id'];
    if (userId) {
      this.isEditing = true;
      await this.loadUser(parseInt(userId));
    }
  }

  async loadUser(id: number) {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getUser(id));
      if (response.success) {
        this.user = response.data;
        this.originalEmail = this.user.email || '';
      } else {
        this.showToastMessage('Error al cargar el usuario', 'danger');
        this.goBack();
      }
    } catch (error) {
      console.error('Error loading user:', error);
      this.showToastMessage('Error al cargar el usuario', 'danger');
      this.goBack();
    } finally {
      this.loading = false;
    }
  }

  async saveUser() {
    if (!this.validateForm()) {
      return;
    }

    this.saving = true;
    try {
      let response;
      
      if (this.isEditing && this.user.id) {
        // Actualizar usuario existente
        response = await firstValueFrom(this.apiService.updateUser(this.user.id, this.user));
      } else {
        // Crear nuevo usuario (aunque no se usa en este caso, mantenemos la lógica)
        this.showToastMessage('La creación de usuarios debe hacerse desde el registro', 'warning');
        this.saving = false;
        return;
      }

      if (response.success) {
        this.showToastMessage(
          this.isEditing ? 'Usuario actualizado exitosamente' : 'Usuario creado exitosamente',
          'success'
        );
        
        // Esperar un momento para mostrar el toast y luego navegar
        setTimeout(() => {
          this.goBack();
        }, 1500);
      } else {
        this.showToastMessage(response.message || 'Error al guardar el usuario', 'danger');
      }
    } catch (error: any) {
      console.error('Error saving user:', error);
      let errorMessage = 'Error al guardar el usuario';
      
      if (error.error?.message) {
        errorMessage = error.error.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      this.showToastMessage(errorMessage, 'danger');
    } finally {
      this.saving = false;
    }
  }

  validateForm(): boolean {
    // Validar nombre
    if (!this.user.name || this.user.name.trim().length < 2) {
      this.showToastMessage('El nombre debe tener al menos 2 caracteres', 'warning');
      return false;
    }

    // Validar email
    if (!this.user.email || !this.isValidEmail(this.user.email)) {
      this.showToastMessage('Por favor ingresa un email válido', 'warning');
      return false;
    }

    // Validar teléfono (opcional pero si se proporciona debe ser válido)
    if (this.user.phone && !this.isValidPhone(this.user.phone)) {
      this.showToastMessage('Por favor ingresa un teléfono válido', 'warning');
      return false;
    }

    // Validar rol
    if (!this.user.role || !['admin', 'customer'].includes(this.user.role)) {
      this.showToastMessage('Por favor selecciona un rol válido', 'warning');
      return false;
    }

    return true;
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  isValidPhone(phone: string): boolean {
    // Validar que contenga solo números, espacios, guiones y paréntesis
    const phoneRegex = /^[\d\s\-\(\)\+]+$/;
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 7;
  }

  onRoleChange() {
    // Si se cambia a admin, mostrar advertencia
    if (this.user.role === 'admin') {
      this.showToastMessage('Ten cuidado al asignar permisos de administrador', 'warning');
    }
  }

  onStatusChange() {
    // Si se desactiva el usuario, mostrar advertencia
    if (!this.user.is_active) {
      this.showToastMessage('El usuario no podrá acceder al sistema', 'warning');
    }
  }

  showToastMessage(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  dismissToast() {
    this.showToast = false;
  }

  goBack() {
    this.router.navigate(['/tabs/users']);
  }

  getPageTitle(): string {
    return this.isEditing ? 'Editar Usuario' : 'Nuevo Usuario';
  }

  getSaveButtonText(): string {
    if (this.saving) {
      return this.isEditing ? 'Actualizando...' : 'Creando...';
    }
    return this.isEditing ? 'Actualizar Usuario' : 'Crear Usuario';
  }
}
