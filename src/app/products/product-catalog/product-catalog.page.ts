import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { 
  IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, 
  IonMenuButton, IonIcon, IonCard, IonCardContent, IonItem, IonLabel, 
  IonSpinner, IonText, IonSearchbar, IonSelect, IonSelectOption, 
  IonToast, IonBadge, IonRow, IonCol, IonThumbnail, IonList, 
  IonFab, IonFabButton, IonModal
} from '@ionic/angular/standalone';
import { ApiService, Product, Category } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { 
  storefrontOutline, refreshOutline, cartOutline, cart, addOutline, 
  removeOutline, eyeOutline, closeOutline, trashOutline, cardOutline,
  chevronBackOutline, chevronForwardOutline
} from 'ionicons/icons';

export interface CartItem {
  product: Product;
  quantity: number;
  subtotal: number;
}

@Component({
  selector: 'app-product-catalog',
  templateUrl: './product-catalog.page.html',
  styleUrls: ['./product-catalog.page.scss'],
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, 
    IonMenuButton, CommonModule, FormsModule, IonIcon, IonCard, IonCardContent, 
    IonItem, IonLabel, IonSpinner, IonText, IonSearchbar, IonSelect, 
    IonSelectOption, IonToast, IonBadge, IonRow, IonCol, IonThumbnail, 
    IonList, IonFab, IonFabButton, IonModal
  ]
})
export class ProductCatalogPage implements OnInit {
  products: Product[] = [];
  filteredProducts: Product[] = [];
  categories: Category[] = [];
  cartItems: CartItem[] = [];
  loading = false;
  searchTerm = '';
  selectedCategory = '';
  currentPage = 1;
  totalPages = 1;
  
  // Cart modal
  showCartModal = false;
  
  // Toast messages
  showToastMessage = false;
  toastMessage = '';
  toastColor = 'success';
  
  // Product quantities for selection
  productQuantities: { [key: number]: number } = {};

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    addIcons({
      storefrontOutline,
      refreshOutline,
      cartOutline,
      cart,
      addOutline,
      removeOutline,
      eyeOutline,
      closeOutline,
      trashOutline,
      cardOutline,
      chevronBackOutline,
      chevronForwardOutline
    });
    
    // No inicializar cantidades aquí ya que products está vacío
  }

  ngOnInit() {
    this.loadData();
    this.loadCartFromStorage();
  }

  async loadData() {
    this.loading = true;
    try {
      // Load categories and products in parallel
      const [categoriesResponse, productsResponse] = await Promise.all([
        firstValueFrom(this.apiService.getCategories()),
        firstValueFrom(this.apiService.getProducts())
      ]);

      if (categoriesResponse?.success) {
        this.categories = categoriesResponse.data;
      }

      if (productsResponse?.success) {
        this.products = productsResponse.data;
        this.filteredProducts = this.products;
        // Inicializar cantidades después de cargar productos
        this.initializeProductQuantities();
      }
    } catch (error) {
      console.error('Error loading data:', error);
      this.showToast('Error al cargar los datos', 'danger');
    } finally {
      this.loading = false;
    }
  }

  async loadProducts() {
    this.loading = true;
    try {
      const response = await firstValueFrom(
        this.apiService.getProducts(this.currentPage, 12, 'name', 'asc', this.searchTerm, this.selectedCategory ? parseInt(this.selectedCategory) : undefined)
      );
      
      if (response.success) {
        this.products = response.data;
        this.filteredProducts = response.data;
        this.currentPage = response.pagination.current_page;
        this.totalPages = response.pagination.last_page;
        
        // Inicializar cantidades después de cargar productos
        this.initializeProductQuantities();
      }
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      this.loading = false;
    }
  }

  async loadCategories() {
    try {
      const response = await firstValueFrom(this.apiService.getCategories());
      if (response && response.success) {
        this.categories = response.data;
      }
    } catch (error) {
      console.error('Error loading categories:', error);
      throw error;
    }
  }

  async loadProductsByCategory(categoryId: number) {
    this.loading = true;
    try {
      const response = await firstValueFrom(this.apiService.getProductsByCategory(categoryId));
      if (response?.success) {
        this.filteredProducts = response.data;
      } else {
        this.showToast('Error al cargar productos de la categoría', 'danger');
      }
    } catch (error) {
      console.error('Error loading products by category:', error);
      this.showToast('Error al cargar productos de la categoría', 'danger');
    } finally {
      this.loading = false;
    }
  }

  onSearch() {
    this.currentPage = 1;
    this.loadProducts();
  }

  onCategoryChange() {
    this.currentPage = 1;
    this.loadProducts();
  }

  async refreshProducts() {
    await this.loadProducts();
    this.showToast('Productos actualizados', 'success');
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.loadProducts();
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadProducts();
    }
  }

  // Cart functionality
  getProductQuantity(productId: number): number {
    return this.productQuantities[productId] || 1;
  }

  increaseQuantity(product: Product) {
    if (product.id && this.productQuantities[product.id] < product.stock) {
      this.productQuantities[product.id]++;
    }
  }

  decreaseQuantity(product: Product) {
    if (product.id && this.productQuantities[product.id] > 1) {
      this.productQuantities[product.id]--;
    }
  }

  addToCart(product: Product) {
    if (!product.id) return;
    
    const quantity = this.productQuantities[product.id] || 1; // Asegurar que siempre hay una cantidad válida
    const existingItemIndex = this.cartItems.findIndex(item => item.product.id === product.id);
    
    if (existingItemIndex >= 0) {
      // Update existing item
      this.cartItems[existingItemIndex].quantity = quantity;
      this.cartItems[existingItemIndex].subtotal = product.price * quantity;
      this.showToast('Cantidad actualizada en el carrito', 'success');
    } else {
      // Add new item
      const cartItem: CartItem = {
        product: product,
        quantity: quantity,
        subtotal: product.price * quantity
      };
      this.cartItems.push(cartItem);
      this.showToast('Producto agregado al carrito', 'success');
    }
    
    this.saveCartToStorage();
    console.log('Cart items after adding:', this.cartItems);
    console.log('Cart subtotal:', this.getCartSubtotal());
    console.log('Cart tax:', this.getCartTax());
    console.log('Cart total:', this.getCartTotal());
  }

  removeFromCart(productId: number) {
    this.cartItems = this.cartItems.filter(item => item.product.id !== productId);
    this.saveCartToStorage();
    this.showToast('Producto eliminado del carrito', 'warning');
  }

  isInCart(productId: number): boolean {
    return this.cartItems.some(item => item.product.id === productId);
  }

  openCart() {
    this.showCartModal = true;
  }

  closeCart() {
    this.showCartModal = false;
  }

  getCartSubtotal(): number {
    return this.cartItems.reduce((total, item) => total + item.subtotal, 0);
  }

  getCartTax(): number {
    return this.getCartSubtotal() * 0.18; // 18% IGV
  }

  getCartTotal(): number {
    return this.getCartSubtotal() + this.getCartTax();
  }

  goToCheckout() {
    if (this.cartItems.length === 0) {
      this.showToast('El carrito está vacío', 'warning');
      return;
    }
    
    // Cerrar el modal del carrito antes de navegar
    this.showCartModal = false;
    
    // Pequeño delay para asegurar que el modal se cierre antes de navegar
    setTimeout(() => {
      this.router.navigate(['/checkout']);
    }, 100);
  }

  showToast(message: string, color: string = 'success') {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToastMessage = true;
  }

  viewProductDetails(product: Product) {
    // Navigate to product details page
    this.router.navigate(['/product-details', product.id]);
  }

  // Storage methods
  private saveCartToStorage() {
    localStorage.setItem('shoppingCart', JSON.stringify(this.cartItems));
  }

  private loadCartFromStorage() {
    const savedCart = localStorage.getItem('shoppingCart');
    if (savedCart) {
      try {
        this.cartItems = JSON.parse(savedCart);
        
        // Initialize quantities based on cart items
        this.cartItems.forEach(item => {
          if (item.product.id) {
            this.productQuantities[item.product.id] = item.quantity;
          }
        });
      } catch (error) {
        console.error('Error loading cart from storage:', error);
        this.cartItems = [];
      }
    }
  }

  dismissToast() {
    this.showToastMessage = false;
  }

  private initializeProductQuantities() {
    // Inicializar cantidades por defecto para productos
    this.products.forEach(product => {
      if (product.id && !this.productQuantities[product.id]) {
        this.productQuantities[product.id] = 1;
      }
    });
  }
}