import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule, LoadingController, AlertController } from '@ionic/angular';
import { ApiService, Order, PaginatedResponse } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-order-history',
  templateUrl: './order-history.page.html',
  styleUrls: ['./order-history.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class OrderHistoryPage implements OnInit {
  orders: Order[] = [];
  loading = false;
  currentPage = 1;
  totalPages = 1;
  hasMorePages = false;

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private loadingController: LoadingController,
    private alertController: AlertController
  ) { }

  ngOnInit() {
    console.log('OrderHistoryPage - ngOnInit - Checking authentication');
    
    // Verificar autenticación
    if (!this.authService.isAuthenticated()) {
      console.log('OrderHistoryPage - User not authenticated, redirecting to login');
      this.router.navigate(['/auth/login']);
      return;
    }
    
    const currentUser = this.authService.getCurrentUser();
    console.log('OrderHistoryPage - Current user:', currentUser);
    
    this.loadOrders();
  }

  async loadOrders(page: number = 1) {
    this.loading = true;
    
    const loading = await this.loadingController.create({
      message: 'Cargando pedidos...'
    });
    await loading.present();

    console.log('Loading orders for page:', page);
    console.log('Current token:', localStorage.getItem('auth_token'));
    
    this.apiService.getMyOrders(page, 10).subscribe({
      next: (response: PaginatedResponse<Order>) => {
        console.log('Orders response:', response);
        console.log('Response structure:', JSON.stringify(response, null, 2));
        
        if (response && response.success) {
          // Verificar que data existe y es un array
          if (response.data && Array.isArray(response.data)) {
            if (page === 1) {
              this.orders = response.data;
            } else {
              this.orders = [...this.orders, ...response.data];
            }
            console.log('Orders loaded:', this.orders.length);
          } else {
            console.warn('Response data is not an array:', response.data);
            this.orders = [];
          }
          
          // Verificar que pagination existe antes de acceder a sus propiedades
          if (response.pagination) {
            this.currentPage = response.pagination.current_page || page;
            this.totalPages = response.pagination.last_page || 1;
            this.hasMorePages = response.pagination.has_more_pages || false;
            console.log('Pagination info:', {
              currentPage: this.currentPage,
              totalPages: this.totalPages,
              hasMorePages: this.hasMorePages
            });
          } else {
            console.warn('No pagination info in response');
            this.currentPage = page;
            this.totalPages = 1;
            this.hasMorePages = false;
          }
        } else {
          console.error('Failed to load orders:', response);
          this.showErrorAlert('No se pudieron cargar los pedidos.');
        }
        
        loading.dismiss();
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading orders:', error);
        console.error('Error details:', JSON.stringify(error, null, 2));
        
        // Verificar si es un error de autenticación
        if (error.status === 401) {
          console.log('Authentication error, redirecting to login');
          this.router.navigate(['/login']);
        } else {
          this.showErrorAlert('Error al cargar los pedidos. Por favor, intenta de nuevo.');
        }
        
        loading.dismiss();
        this.loading = false;
      }
    });
  }

  loadMoreOrders() {
    if (this.hasMorePages && !this.loading) {
      this.loadOrders(this.currentPage + 1);
    }
  }

  async refreshOrders(event: any) {
    this.currentPage = 1;
    await this.loadOrders(1);
    event.target.complete();
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      'pending': 'warning',
      'confirmed': 'primary',
      'processing': 'secondary',
      'shipped': 'tertiary',
      'delivered': 'success',
      'cancelled': 'danger'
    };
    return colors[status] || 'medium';
  }

  getStatusText(status: string): string {
    const texts: { [key: string]: string } = {
      'pending': 'Pendiente',
      'confirmed': 'Confirmado',
      'processing': 'Procesando',
      'shipped': 'Enviado',
      'delivered': 'Entregado',
      'cancelled': 'Cancelado'
    };
    return texts[status] || status;
  }

  async cancelOrder(order: Order) {
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      this.showErrorAlert('Este pedido no se puede cancelar');
      return;
    }

    const alert = await this.alertController.create({
      header: 'Cancelar Pedido',
      message: `¿Estás seguro de que deseas cancelar el pedido ${order.order_number}?`,
      buttons: [
        {
          text: 'No',
          role: 'cancel'
        },
        {
          text: 'Sí, cancelar',
          handler: () => {
            this.performCancelOrder(order);
          }
        }
      ]
    });

    await alert.present();
  }

  private async performCancelOrder(order: Order) {
    const loading = await this.loadingController.create({
      message: 'Cancelando pedido...'
    });
    await loading.present();

    try {
      this.apiService.cancelOrder(order.id!).subscribe({
        next: (response) => {
          if (response.success) {
            // Actualizar el estado del pedido en la lista
            const index = this.orders.findIndex(o => o.id === order.id);
            if (index !== -1) {
              this.orders[index].status = 'cancelled';
            }
            this.showSuccessAlert('Pedido cancelado exitosamente');
          }
        },
        error: (error) => {
          console.error('Error cancelling order:', error);
          this.showErrorAlert('Error al cancelar el pedido');
        },
        complete: () => {
          loading.dismiss();
        }
      });
    } catch (error) {
      loading.dismiss();
      this.showErrorAlert('Error al cancelar el pedido');
    }
  }

  private async showErrorAlert(message: string) {
    const alert = await this.alertController.create({
      header: 'Error',
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }

  private async showSuccessAlert(message: string) {
    const alert = await this.alertController.create({
      header: 'Éxito',
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }
}
