import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons } from '@ionic/angular/standalone';
import { ApiService, Product, Category } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-product-form',
  templateUrl: './product-form.page.html',
  styleUrls: ['./product-form.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonItem, IonLabel, IonInput, IonTextarea, IonSelect, IonSelectOption, IonButton, IonSpinner, IonToast, IonBackButton, IonButtons, CommonModule, FormsModule],
})
export class ProductFormPage implements OnInit {
  product: Partial<Product> = {
    name: '',
    description: '',
    price: 0,
    stock: 0,
    sku: '',
    category_id: 0
  };
  categories: Category[] = [];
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
      this.router.navigate(['/tabs/products']);
      return;
    }

    await this.loadCategories();
    
    // Verificar si estamos editando un producto
    const productId = this.route.snapshot.queryParams['id'];
    if (productId) {
      this.isEditing = true;
      await this.loadProduct(productId);
    }
  }

  async loadCategories() {
    try {
      const response = await firstValueFrom(this.apiService.getCategories());
      if (response?.success) {
        this.categories = response.data;
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      this.showToastMessage('Error al cargar las categorías', 'danger');
      setTimeout(() => {
        this.router.navigate(['/tabs/products']);
      }, 2000);
    }
  }

  async loadProduct(id: number) {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getProduct(id));
      if (response?.success) {
        this.product = response.data;
      } else {
        this.showToastMessage('Producto no encontrado', 'danger');
        setTimeout(() => {
          this.router.navigate(['/tabs/products']);
        }, 2000);
      }
    } catch (error) {
      console.error('Error loading product:', error);
      this.showToastMessage('Error al cargar el producto', 'danger');
      setTimeout(() => {
        this.router.navigate(['/tabs/products']);
      }, 2000);
    } finally {
      this.loading = false;
    }
  }

  async saveProduct() {
    if (!this.validateForm()) {
      return;
    }

    this.saving = true;
    try {
      let response;
      if (this.isEditing) {
        response = await firstValueFrom(this.apiService.updateProduct(this.product.id!, this.product));
      } else {
        response = await firstValueFrom(this.apiService.createProduct(this.product));
      }

      if (response?.success) {
        this.showToastMessage(
          this.isEditing ? 'Producto actualizado exitosamente' : 'Producto creado exitosamente',
          'success'
        );
        setTimeout(() => {
          this.router.navigate(['/tabs/products']);
        }, 1500);
      } else {
        this.showToastMessage(response?.message || 'Error al guardar producto', 'danger');
      }
    } catch (error: any) {
      console.error('Error saving product:', error);
      let errorMessage = 'Error al guardar producto';
      if (error.error?.message) {
        errorMessage = error.error.message;
      } else if (error.error?.errors) {
        const errors = (Object.values(error.error.errors) as string[][]).flat();
        errorMessage = errors.join(', ');
      }
      this.showToastMessage(errorMessage, 'danger');
    } finally {
      this.saving = false;
    }
  }

  validateForm(): boolean {
    if (!this.product.name?.trim()) {
      this.showToastMessage('El nombre es requerido', 'warning');
      return false;
    }
    if (!this.product.price || this.product.price <= 0) {
      this.showToastMessage('El precio debe ser mayor a 0', 'warning');
      return false;
    }
    if (!this.product.stock || this.product.stock < 0) {
      this.showToastMessage('El stock debe ser mayor o igual a 0', 'warning');
      return false;
    }
    if (!this.product.category_id) {
      this.showToastMessage('Debe seleccionar una categoría', 'warning');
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
    this.router.navigate(['/tabs/products']);
  }
}
