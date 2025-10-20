import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonFab, IonFabButton, IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonSpinner, IonSearchbar, IonToast } from '@ionic/angular/standalone';
import { ApiService, Category } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, searchOutline } from 'ionicons/icons';

@Component({
  selector: 'app-categories',
  templateUrl: './categories.page.html',
  styleUrls: ['./categories.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonFab, IonFabButton, IonIcon, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonSpinner, IonSearchbar, IonToast, CommonModule, FormsModule],
})
export class CategoriesPage implements OnInit {
  categories: Category[] = [];
  filteredCategories: Category[] = [];
  loading = false;
  searchTerm = '';
  
  // Delete confirmation
  showDeleteAlert = false;
  categoryToDelete: Category | null = null;
  
  // Toast messages
  showToast = false;
  toastMessage = '';
  toastColor = 'success';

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
      handler: () => this.deleteCategory()
    }
  ];

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ addOutline, createOutline, trashOutline, searchOutline });
  }

  async ngOnInit() {
    // Verificar autenticación
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    await this.loadCategories();
  }

  async loadCategories() {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getCategories());
      if (response?.success) {
        this.categories = response.data;
        this.applyFilters();
      } else {
        this.showToastMessage('Error al cargar las categorías', 'danger');
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      this.showToastMessage('Error al cargar las categorías', 'danger');
    } finally {
      this.loading = false;
    }
  }

  onSearchChange(event: any) {
    this.searchTerm = event.detail.value;
    this.applyFilters();
  }

  applyFilters() {
    this.filteredCategories = this.categories.filter(category =>
      category.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
      (category.description && category.description.toLowerCase().includes(this.searchTerm.toLowerCase()))
    );
  }

  createCategory() {
    if (!this.authService.isAdmin()) {
      this.showToastMessage('No tienes permisos para crear categorías', 'warning');
      return;
    }
    this.router.navigate(['/category-form']);
  }

  editCategory(category: Category) {
    if (!this.authService.isAdmin()) {
      this.showToastMessage('No tienes permisos para editar categorías', 'warning');
      return;
    }
    this.router.navigate(['/category-form'], {
      queryParams: { id: category.id }
    });
  }

  confirmDelete(category: Category) {
    if (!this.authService.isAdmin()) {
      this.showToastMessage('No tienes permisos para eliminar categorías', 'warning');
      return;
    }
    if (confirm(`¿Estás seguro de que deseas eliminar la categoría "${category.name}"?`)) {
      this.deleteCategory(category);
    }
  }

  cancelDelete() {
    this.categoryToDelete = null;
    this.showDeleteAlert = false;
  }

  async deleteCategory(category?: Category) {
    const categoryToDelete = category || this.categoryToDelete;
    if (!categoryToDelete || !categoryToDelete.id) return;

    try {
      const response = await firstValueFrom(this.apiService.deleteCategory(categoryToDelete.id));
      if (response?.success) {
        this.showToastMessage('Categoría eliminada exitosamente', 'success');
        await this.loadCategories();
      } else {
        this.showToastMessage(response?.message || 'Error al eliminar categoría', 'danger');
      }
    } catch (error) {
      console.error('Error deleting category:', error);
      this.showToastMessage('Error al eliminar categoría', 'danger');
    } finally {
      this.showDeleteAlert = false;
      this.categoryToDelete = null;
    }
  }

  showToastMessage(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  // Check if user is admin for template
  isAdmin(): boolean {
    return this.authService.isAdmin();
  }
}
