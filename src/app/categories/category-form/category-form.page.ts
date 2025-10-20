import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonTextarea, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons } from '@ionic/angular/standalone';
import { ApiService, Category } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-category-form',
  templateUrl: './category-form.page.html',
  styleUrls: ['./category-form.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonTextarea, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons, CommonModule, FormsModule],
})
export class CategoryFormPage implements OnInit {
  category: Partial<Category> = {
    name: '',
    description: ''
  };
  isEditing = false;
  loading = false;
  saving = false;
  showToast = false;
  toastMessage = '';
  toastColor = 'success';

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  async ngOnInit() {
    // Verificar autenticación y rol de admin
    if (!this.authService.isAuthenticated() || !this.authService.isAdmin()) {
      this.router.navigate(['/login']);
      return;
    }
    
    // Verificar si estamos editando una categoría
    const categoryId = this.route.snapshot.queryParams['id'];
    if (categoryId) {
      this.isEditing = true;
      await this.loadCategory(categoryId);
    }
  }

  async loadCategory(id: number) {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getCategory(id));
      if (response?.success) {
        this.category = response.data;
      } else {
        this.showToastMessage('Categoría no encontrada', 'danger');
        setTimeout(() => {
          this.router.navigate(['/tabs/categories']);
        }, 2000);
      }
    } catch (error) {
      console.error('Error loading category:', error);
      this.showToastMessage('Error al cargar la categoría', 'danger');
      setTimeout(() => {
        this.router.navigate(['/tabs/categories']);
      }, 2000);
    } finally {
      this.loading = false;
    }
  }

  async saveCategory() {
    if (!this.validateForm()) {
      return;
    }

    this.saving = true;
    try {
      let response;
      if (this.isEditing) {
        response = await firstValueFrom(this.apiService.updateCategory(this.category.id!, this.category));
      } else {
        response = await firstValueFrom(this.apiService.createCategory(this.category));
      }

      if (response?.success) {
        this.showToastMessage(
          this.isEditing ? 'Categoría actualizada exitosamente' : 'Categoría creada exitosamente',
          'success'
        );
        setTimeout(() => {
          this.router.navigate(['/tabs/categories']);
        }, 1500);
      } else {
        this.showToastMessage(response?.message || 'Error al guardar la categoría', 'danger');
      }
    } catch (error) {
      console.error('Error saving category:', error);
      this.showToastMessage('Error al guardar la categoría', 'danger');
    } finally {
      this.saving = false;
    }
  }

  validateForm(): boolean {
    if (!this.category.name?.trim()) {
      this.showToastMessage('El nombre es requerido', 'warning');
      return false;
    }
    return true;
  }

  showToastMessage(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  goBack() {
    this.router.navigate(['/tabs/categories']);
  }
}
