import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule, LoadingController, AlertController, ToastController } from '@ionic/angular';
import { ApiService, Order, PaginatedResponse } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.page.html',
  styleUrls: ['./admin-orders.page.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule, FormsModule]
})
export class AdminOrdersPage implements OnInit {
  orders: Order[] = [];
  loading = false;
  currentPage = 1;
  totalPages = 1;
  hasMorePages = false;
  selectedStatus = '';
  searchTerm = '';
  
  statusOptions = [
    { value: '', label: 'Todos los estados' },
    { value: 'pending', label: 'Pendiente' },
    { value: 'confirmed', label: 'Confirmado' },
    { value: 'processing', label: 'Procesando' },
    { value: 'shipped', label: 'Enviado' },
    { value: 'delivered', label: 'Entregado' },
    { value: 'cancelled', label: 'Cancelado' }
  ];

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router,
    private loadingController: LoadingController,
    private alertController: AlertController,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    // Verificar que sea admin
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/tabs/home']);
      return;
    }
    
    this.loadOrders();
  }

  async loadOrders(page: number = 1) {
    this.loading = true;
    
    const loading = await this.loadingController.create({
      message: 'Cargando pedidos...'
    });
    await loading.present();

    this.apiService.getAllOrders(page, 10, this.selectedStatus || undefined).subscribe({
      next: (response: PaginatedResponse<Order>) => {
        if (response && response.success) {
          if (response.data && Array.isArray(response.data)) {
            if (page === 1) {
              this.orders = response.data;
            } else {
              this.orders = [...this.orders, ...response.data];
            }
          } else {
            this.orders = [];
          }
          
          if (response.pagination) {
            this.currentPage = response.pagination.current_page || page;
            this.totalPages = response.pagination.last_page || 1;
            this.hasMorePages = response.pagination.has_more_pages || false;
          }
        } else {
          this.orders = [];
        }
      },
      error: (error) => {
        console.error('Error loading orders:', error);
        this.showErrorToast('Error al cargar los pedidos');
        this.orders = [];
      },
      complete: () => {
        this.loading = false;
        loading.dismiss();
      }
    });
  }

  onStatusFilterChange() {
    this.currentPage = 1;
    this.loadOrders(1);
  }

  onStatusChange() {
    this.currentPage = 1;
    this.loadOrders(1);
  }

  onSearch() {
    this.currentPage = 1;
    this.loadOrders(1);
  }

  loadMoreOrders() {
    if (this.hasMorePages && !this.loading) {
      this.loadOrders(this.currentPage + 1);
    }
  }

  async refreshOrders(event?: any) {
    this.currentPage = 1;
    await this.loadOrders(1);
    if (event) {
      event.target.complete();
    }
  }

  async updateOrderStatus(order: Order, newStatus: string) {
    const alert = await this.alertController.create({
      header: 'Actualizar Estado',
      message: `¿Cambiar el estado del pedido ${order.order_number} a "${this.getStatusText(newStatus)}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Confirmar',
          handler: () => {
            this.performStatusUpdate(order, newStatus);
          }
        }
      ]
    });

    await alert.present();
  }

  private async performStatusUpdate(order: Order, newStatus: string) {
    const loading = await this.loadingController.create({
      message: 'Actualizando estado...'
    });
    await loading.present();

    // Debug logging
    console.log('Updating order status:', {
      orderId: order.id,
      newStatus: newStatus,
      currentUser: this.authService.getCurrentUser(),
      isAdmin: this.authService.isAdmin(),
      token: this.authService.getToken()
    });

    this.apiService.updateOrderStatus(order.id!, newStatus).subscribe({
      next: (response) => {
        console.log('Update response:', response);
        if (response.success) {
          // Actualizar el estado del pedido en la lista
          const index = this.orders.findIndex(o => o.id === order.id);
          if (index !== -1) {
            this.orders[index].status = newStatus as any;
          }
          this.showSuccessToast('Estado actualizado exitosamente');
        } else {
          console.error('Update failed:', response);
          this.showErrorToast('Error al actualizar el estado: ' + (response.message || 'Error desconocido'));
        }
      },
      error: (error) => {
        console.error('Error updating order status:', error);
        console.error('Error details:', {
          status: error.status,
          statusText: error.statusText,
          message: error.message,
          error: error.error
        });
        
        if (error.status === 401) {
          this.showErrorToast('Error de autenticación. Por favor, inicia sesión nuevamente.');
          this.router.navigate(['/login']);
        } else if (error.status === 403) {
          this.showErrorToast('No tienes permisos para realizar esta acción.');
        } else {
          this.showErrorToast('Error al actualizar el estado: ' + (error.error?.message || error.message || 'Error desconocido'));
        }
      },
      complete: () => {
        loading.dismiss();
      }
    });
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'pending': return 'warning';
      case 'confirmed': return 'primary';
      case 'processing': return 'secondary';
      case 'shipped': return 'tertiary';
      case 'delivered': return 'success';
      case 'cancelled': return 'danger';
      default: return 'medium';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'pending': return 'Pendiente';
      case 'confirmed': return 'Confirmado';
      case 'processing': return 'Procesando';
      case 'shipped': return 'Enviado';
      case 'delivered': return 'Entregado';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'pending': return 'time-outline';
      case 'confirmed': return 'checkmark-circle-outline';
      case 'processing': return 'cog-outline';
      case 'shipped': return 'car-outline';
      case 'delivered': return 'checkmark-done-outline';
      case 'cancelled': return 'close-circle-outline';
      default: return 'help-outline';
    }
  }

  viewOrderDetails(order: Order) {
    // Navegar a los detalles del pedido
    this.router.navigate(['/orders/confirmation'], { 
      queryParams: { orderId: order.id } 
    });
  }

  async deleteOrder(order: Order) {
    const alert = await this.alertController.create({
      header: 'Eliminar Pedido',
      message: `¿Estás seguro de que deseas eliminar el pedido ${order.order_number}? Esta acción no se puede deshacer.`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.performOrderDeletion(order);
          }
        }
      ]
    });

    await alert.present();
  }

  private async performOrderDeletion(order: Order) {
    const loading = await this.loadingController.create({
      message: 'Eliminando pedido...'
    });
    await loading.present();

    // Aquí iría la llamada al API para eliminar el pedido
    // Por ahora solo lo removemos de la lista local
    setTimeout(() => {
      const index = this.orders.findIndex(o => o.id === order.id);
      if (index !== -1) {
        this.orders.splice(index, 1);
        this.showSuccessToast('Pedido eliminado exitosamente');
      }
      loading.dismiss();
    }, 1000);
  }

  private async showSuccessToast(message: string) {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color: 'success',
      position: 'top'
    });
    toast.present();
  }

  private async showErrorToast(message: string) {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      color: 'danger',
      position: 'top'
    });
    toast.present();
  }
}