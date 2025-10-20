import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, IonMenuButton, IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonSpinner, IonText, IonSearchbar, IonSelect, IonSelectOption, IonAlert, IonToast, IonRow, IonCol, IonChip, IonAvatar, IonGrid } from '@ionic/angular/standalone';
import { ApiService, User } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, searchOutline, refreshOutline, peopleOutline, personOutline, checkmarkCircleOutline, closeCircleOutline, statsChartOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-users',
  templateUrl: './users.page.html',
  styleUrls: ['./users.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, IonMenuButton, CommonModule, FormsModule, IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonSpinner, IonText, IonSearchbar, IonSelect, IonSelectOption, IonAlert, IonToast, IonRow, IonCol, IonChip, IonAvatar, IonGrid]
})
export class UsersPage implements OnInit {
  users: User[] = [];
  loading = false;
  searchTerm = '';
  selectedRole = '';
  selectedStatus = '';
  currentPage = 1;
  totalPages = 1;
  isAdmin = false;
  
  // Statistics
  statistics: any = {};
  showStatistics = false;
  
  // Delete confirmation
  showDeleteAlert = false;
  userToDelete: User | null = null;
  showToast = false;
  toastMessage = '';
  toastColor = 'success';
  deleteMessage = '';

  // Alert buttons configuration
  alertButtons = [
    {
      text: 'Cancelar',
      role: 'cancel',
      handler: () => this.cancelDelete()
    },
    {
      text: 'Eliminar',
      role: 'destructive',
      handler: () => this.deleteUser()
    }
  ];

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ addOutline, createOutline, trashOutline, searchOutline, refreshOutline, peopleOutline, personOutline, checkmarkCircleOutline, closeCircleOutline, statsChartOutline });
  }

  ngOnInit() {
    this.checkAdminStatus();
    if (this.isAdmin) {
      this.loadData();
    }
  }

  ionViewWillEnter() {
    this.loadData();
  }

  async loadData() {
    if (!this.isAdmin) return;
    
    try {
      await Promise.all([
        this.loadUsers(),
        this.loadStatistics()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  }

  async loadUsers() {
    this.loading = true;
    try {
      const isActive = this.selectedStatus === 'active' ? true : this.selectedStatus === 'inactive' ? false : undefined;
      const response = await firstValueFrom(this.apiService.getUsers(this.currentPage, 15, 'created_at', 'desc', this.searchTerm, this.selectedRole, isActive));
      
      if (response.success) {
        this.users = response.data;
        this.totalPages = response.pagination.last_page;
      }
    } catch (error) {
      console.error('Error loading users:', error);
      this.showToastMessage('Error al cargar usuarios', 'danger');
    } finally {
      this.loading = false;
    }
  }

  async loadStatistics() {
    try {
      const response = await firstValueFrom(this.apiService.getUserStatistics());
      if (response.success) {
        this.statistics = response.data;
      }
    } catch (error) {
      console.error('Error loading statistics:', error);
    }
  }

  onSearch() {
    this.currentPage = 1;
    this.loadUsers();
  }

  onRoleChange() {
    this.currentPage = 1;
    this.loadUsers();
  }

  onStatusChange() {
    this.currentPage = 1;
    this.loadUsers();
  }

  toggleStatistics() {
    this.showStatistics = !this.showStatistics;
  }

  editUser(user: User) {
    this.router.navigate(['/user-form'], {
      queryParams: { id: user.id }
    });
  }

  confirmDelete(user: User) {
    this.userToDelete = user;
    this.deleteMessage = `¿Estás seguro de que deseas eliminar al usuario "${user.name}"? Esta acción no se puede deshacer.`;
    this.showDeleteAlert = true;
  }

  async deleteUser() {
    if (!this.userToDelete) return;

    try {
      const response = await firstValueFrom(this.apiService.deleteUser(this.userToDelete.id));
      if (response.success) {
        this.showToastMessage('Usuario eliminado exitosamente', 'success');
        await this.loadData();
      } else {
        this.showToastMessage(response.message || 'Error al eliminar usuario', 'danger');
      }
    } catch (error: any) {
      console.error('Error deleting user:', error);
      const errorMessage = error.error?.message || 'Error al eliminar usuario';
      this.showToastMessage(errorMessage, 'danger');
    } finally {
      this.cancelDelete();
    }
  }

  cancelDelete() {
    this.showDeleteAlert = false;
    this.userToDelete = null;
    this.deleteMessage = '';
  }

  async toggleUserStatus(user: User) {
    try {
      const response = await firstValueFrom(this.apiService.toggleUserStatus(user.id));
      if (response.success) {
        // Actualizar el usuario en la lista local con los datos del servidor
        const userIndex = this.users.findIndex(u => u.id === user.id);
        if (userIndex !== -1) {
          // Usar los datos actualizados del servidor
          this.users[userIndex] = { ...this.users[userIndex], ...response.data };
        }
        
        const action = response.data.is_active ? 'activado' : 'desactivado';
        this.showToastMessage(`Usuario ${action} exitosamente`, 'success');
        
        // NO recargar datos automáticamente para evitar conflictos
        // La actualización local es suficiente y más rápida
      } else {
        this.showToastMessage(response.message || 'Error al cambiar estado del usuario', 'danger');
      }
    } catch (error: any) {
      console.error('Error toggling user status:', error);
      const errorMessage = error.error?.message || 'Error al cambiar estado del usuario';
      this.showToastMessage(errorMessage, 'danger');
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadUsers();
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadUsers();
    }
  }

  private checkAdminStatus() {
    const user = this.authService.getCurrentUser();
    this.isAdmin = user?.role === 'admin';
  }

  private showToastMessage(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  dismissToast() {
    this.showToast = false;
  }

  async refreshUsers() {
    await this.loadData();
  }

  getRoleColor(role: string): string {
    return role === 'admin' ? 'primary' : 'medium';
  }

  getStatusColor(isActive: boolean): string {
    return isActive ? 'success' : 'danger';
  }

  getStatusText(isActive: boolean): string {
    return isActive ? 'Activo' : 'Inactivo';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}
