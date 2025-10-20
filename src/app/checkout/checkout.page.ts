import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService, CreateOrderRequest, Order } from '../services/api.service';
import { firstValueFrom } from 'rxjs';

interface CartItem {
  product: {
    id: number;
    name: string;
    price: number;
    stock: number;
    image?: string;
  };
  quantity: number;
  subtotal: number;
}

interface Address {
  street: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.page.html',
  styleUrls: ['./checkout.page.scss'],
  standalone: true,
  imports: [IonicModule, FormsModule, CommonModule]
})
export class CheckoutPage implements OnInit {
  cartItems: CartItem[] = [];
  subtotal: number = 0;
  tax: number = 0;
  shippingCost: number = 50; // Costo fijo de envío
  total: number = 0;
  
  shippingAddress: Address = {
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Perú'
  };

  billingAddress: Address = {
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Perú'
  };
  
  sameAsShipping: boolean = true;
  orderNotes: string = '';
  processing: boolean = false;
  
  // Toast properties
  showToast: boolean = false;
  toastMessage: string = '';
  toastColor: string = 'success';

  constructor(
    private router: Router,
    private location: Location,
    private apiService: ApiService
  ) { }

  ngOnInit() {
    this.loadCartItems();
    this.calculateTotals();
  }

  loadCartItems() {
    const savedCart = localStorage.getItem('shoppingCart');
    if (savedCart) {
      this.cartItems = JSON.parse(savedCart);
      this.calculateTotals();
    } else {
      // Si no hay items en el carrito, redirigir al catálogo
      this.router.navigate(['/products/catalog']);
    }
  }

  calculateTotals() {
    this.subtotal = this.cartItems.reduce((sum, item) => sum + item.subtotal, 0);
    this.tax = this.subtotal * 0.18; // IGV del 18%
    this.total = this.subtotal + this.tax + this.shippingCost;
  }

  onSameAsShippingChange() {
    if (this.sameAsShipping) {
      this.billingAddress = { ...this.shippingAddress };
    } else {
      this.billingAddress = {
        street: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'Perú'
      };
    }
  }

  async processOrder() {
    console.log('processOrder called');
    
    // Verificar autenticación
    const token = localStorage.getItem('auth_token');
    console.log('Auth token:', token ? 'Present' : 'Missing');
    
    if (!token) {
      this.showToastMessage('Debes iniciar sesión para realizar un pedido', 'danger');
      this.router.navigate(['/login']);
      return;
    }
    
    if (!this.validateForm()) {
      console.log('Form validation failed');
      this.showToastMessage('Por favor completa todos los campos requeridos', 'danger');
      return;
    }

    console.log('Form validation passed');
    this.processing = true;

    try {
      // Preparar los datos de la orden
      const orderData: CreateOrderRequest = {
        items: this.cartItems.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
          price: item.product.price
        })),
        shipping_address: this.shippingAddress,
        billing_address: this.sameAsShipping ? this.shippingAddress : this.billingAddress,
        notes: this.orderNotes || undefined,
        subtotal: this.subtotal,
        tax: this.tax,
        shipping_cost: this.shippingCost,
        total: this.total
      };

      console.log('Order data prepared:', orderData);
      console.log('API URL:', this.apiService['apiUrl']);
      console.log('Token:', this.apiService['token']);

      // Crear la orden
      console.log('Calling createOrder API...');
      const response = await firstValueFrom(this.apiService.createOrder(orderData));
      console.log('API response:', response);
      
      if (response?.success && response.data) {
        console.log('Order created successfully:', response.data);
        
        // Limpiar el carrito
        localStorage.removeItem('cart');
        
        // Mostrar mensaje de éxito
        this.showToastMessage('¡Pedido creado exitosamente!', 'success');
        
        // Redirigir a la página de confirmación o mis pedidos
        setTimeout(() => {
          this.router.navigate(['/orders/confirmation'], {
            queryParams: { orderId: response.data.id }
          });
        }, 2000);
      } else {
        console.log('API response indicates failure:', response);
        throw new Error(response?.message || 'Error al crear el pedido');
      }
    } catch (error: any) {
      console.error('Error creating order:', error);
      console.error('Error details:', {
        status: error?.status,
        statusText: error?.statusText,
        error: error?.error,
        message: error?.message,
        url: error?.url
      });
      
      let errorMessage = 'Error al procesar el pedido. Intenta nuevamente.';
      
      if (error?.error?.message) {
        errorMessage = error.error.message;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (error?.status === 0) {
        errorMessage = 'No se puede conectar con el servidor. Verifica tu conexión.';
      } else if (error?.status === 401) {
        errorMessage = 'No tienes autorización. Por favor inicia sesión nuevamente.';
        // Redirigir al login si no está autenticado
        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      } else if (error?.status === 422) {
        errorMessage = 'Datos inválidos. Verifica la información del pedido.';
      }
      
      this.showToastMessage(errorMessage, 'danger');
    } finally {
      this.processing = false;
    }
  }

  validateForm(): boolean {
    // Validar dirección de envío
    if (!this.shippingAddress.street?.trim() || !this.shippingAddress.city?.trim() || 
        !this.shippingAddress.state?.trim() || !this.shippingAddress.postal_code?.toString().trim()) {
      console.log('Shipping address validation failed:', this.shippingAddress);
      return false;
    }

    // Validar dirección de facturación si es diferente
    if (!this.sameAsShipping) {
      if (!this.billingAddress.street?.trim() || !this.billingAddress.city?.trim() || 
          !this.billingAddress.state?.trim() || !this.billingAddress.postal_code?.toString().trim()) {
        console.log('Billing address validation failed:', this.billingAddress);
        return false;
      }
    }

    // Validar que haya items en el carrito
    if (this.cartItems.length === 0) {
      console.log('No items in cart');
      return false;
    }

    return true;
  }

  goBack() {
    this.location.back();
  }

  showToastMessage(message: string, color: string = 'success') {
    this.toastMessage = message;
    this.toastColor = color;
    this.showToast = true;
  }

  dismissToast() {
    this.showToast = false;
  }
}