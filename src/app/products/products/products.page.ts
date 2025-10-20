import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, IonMenuButton, IonIcon, IonCard, IonCardContent, IonItem, IonLabel, IonSpinner, IonText, IonSearchbar, IonSelect, IonSelectOption, IonAlert, IonToast, IonBadge, IonRow, IonCol } from '@ionic/angular/standalone';
import { ApiService, Product, Category } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { addOutline, createOutline, trashOutline, searchOutline, refreshOutline, cubeOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-products',
  templateUrl: './products.page.html',
  styleUrls: ['./products.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, IonMenuButton, CommonModule, FormsModule, IonIcon, IonCard, IonCardContent, IonItem, IonLabel, IonSpinner, IonText, IonSearchbar, IonSelect, IonSelectOption, IonAlert, IonToast, IonBadge, IonRow, IonCol]
})
export class ProductsPage implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];
  loading = false;
  searchTerm = '';
  selectedCategory = '';
  currentPage = 1;
  totalPages = 1;
  isAdmin = false;
  
  // Delete confirmation
  showDeleteAlert = false;
  productToDelete: Product | null = null;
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
      handler: () => this.deleteProduct()
    }
  ];

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({ addOutline, createOutline, trashOutline, searchOutline, refreshOutline, cubeOutline });
  }

  ngOnInit() {
    this.isAdmin = this.authService.isAdmin();
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }
    
    this.loadData();
  }

  // Método que se ejecuta cada vez que la página se va a mostrar
  ionViewWillEnter() {
    this.loadData();
  }

  async loadData() {
    this.loading = true;
    try {
      // Load categories
      const categoriesResponse = await firstValueFrom(this.apiService.getCategories());
      if (categoriesResponse?.success) {
        this.categories = categoriesResponse.data;
      }

      // Load products
      await this.loadProducts();
    } catch (error) {
      console.error('Error loading data:', error);
      this.showToastMessage('Error al cargar los datos', 'danger');
    } finally {
      this.loading = false;
    }
  }

  async loadProducts() {
    try {
      const response = await firstValueFrom(this.apiService.getProducts(
        this.currentPage, 
        10, 
        'name', 
        'asc', 
        this.searchTerm, 
        this.selectedCategory ? parseInt(this.selectedCategory) : undefined
      ));
      if (response?.success) {
        this.products = response.data;
        this.totalPages = response.pagination.last_page;
      }
    } catch (error) {
      console.error('Error loading products:', error);
      this.showToastMessage('Error al cargar productos', 'danger');
    }
  }

  onSearch() {
    // Filter products by search term
    this.currentPage = 1;
    this.loadProducts();
  }

  onCategoryChange() {
    // Filter products by category
    this.currentPage = 1;
    this.loadProducts();
  }

  async loadProductsByCategory(categoryId: number) {
    try {
      const response = await firstValueFrom(this.apiService.getProductsByCategory(categoryId, this.currentPage, 10));
      if (response?.success) {
        this.products = response.data;
        this.totalPages = response.pagination.last_page;
      }
    } catch (error) {
      console.error('Error loading products by category:', error);
      this.showToastMessage('Error al cargar productos por categoría', 'danger');
    }
  }

  createProduct() {
    this.router.navigate(['/product-form']);
  }

  editProduct(product: Product) {
    this.router.navigate(['/product-form'], { 
      queryParams: { id: product.id } 
    });
  }

  confirmDelete(product: Product) {
    this.productToDelete = product;
    this.deleteMessage = `¿Estás seguro de que deseas eliminar el producto "${product.name}"?`;
    this.showDeleteAlert = true;
  }

  async deleteProduct() {
    if (!this.productToDelete || !this.productToDelete.id) return;

    try {
      const response = await firstValueFrom(this.apiService.deleteProduct(this.productToDelete.id));
      if (response?.success) {
        this.showToastMessage('Producto eliminado exitosamente', 'success');
        this.loadProducts(); // Reload products
      } else {
        this.showToastMessage(response?.message || 'Error al eliminar producto', 'danger');
      }
    } catch (error) {
      console.error('Error deleting product:', error);
      this.showToastMessage('Error al eliminar producto', 'danger');
    } finally {
      this.showDeleteAlert = false;
      this.productToDelete = null;
    }
  }

  cancelDelete() {
    this.showDeleteAlert = false;
    this.productToDelete = null;
  }

  getCategoryName(categoryId: number): string {
    const category = this.categories.find(c => c.id === categoryId);
    return category ? category.name : 'Sin categoría';
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      if (this.selectedCategory) {
        this.loadProductsByCategory(parseInt(this.selectedCategory));
      } else {
        this.loadProducts();
      }
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      if (this.selectedCategory) {
        this.loadProductsByCategory(parseInt(this.selectedCategory));
      } else {
        this.loadProducts();
      }
    }
  }

  private showToastMessage(message: string, color: string) {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  dismissToast() {
    this.showToast = false;
  }

  async refreshProducts() {
    this.searchTerm = '';
    this.selectedCategory = '';
    this.currentPage = 1;
    await this.loadData();
    this.showToastMessage('Productos actualizados', 'success');
  }
}
