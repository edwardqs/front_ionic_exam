import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { 
  IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, 
  IonCardTitle, IonCardContent, IonButton, IonIcon, IonSpinner, IonButtons, IonBackButton, IonBadge
} from '@ionic/angular/standalone';
import { ApiService, Order } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { 
  checkmarkCircleOutline, receiptOutline, homeOutline, 
  storefrontOutline, timeOutline, locationOutline 
} from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-order-confirmation',
  templateUrl: './order-confirmation.page.html',
  styleUrls: ['./order-confirmation.page.scss'],
  standalone: true,
  imports: [
    IonContent, IonHeader, IonTitle, IonToolbar, IonCard, IonCardHeader, 
    IonCardTitle, IonCardContent, IonButton, IonIcon, IonSpinner, IonButtons, IonBackButton, IonBadge,
    CommonModule, FormsModule
  ]
})
export class OrderConfirmationPage implements OnInit {
  order: Order | null = null;
  loading: boolean = true;
  error: string = '';
  orderId: string | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private apiService: ApiService,
    private authService: AuthService
  ) {
    addIcons({ 
      checkmarkCircleOutline, receiptOutline, homeOutline, 
      storefrontOutline, timeOutline, locationOutline 
    });
  }

  ngOnInit() {
    // Verificar autenticación
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    // Obtener el ID del pedido de los query params
    this.route.queryParams.subscribe(params => {
      this.orderId = params['orderId'];
      if (this.orderId) {
        this.loadOrderDetails();
      } else {
        this.error = 'No se encontró el ID del pedido';
        this.loading = false;
      }
    });
  }

  async loadOrderDetails() {
    if (!this.orderId) return;

    try {
      this.loading = true;
      const response = await firstValueFrom(this.apiService.getOrder(parseInt(this.orderId)));
      
      if (response?.success && response.data) {
        this.order = response.data;
      } else {
        this.error = 'No se pudo cargar la información del pedido';
      }
    } catch (error: any) {
      console.error('Error loading order details:', error);
      this.error = 'Error al cargar los detalles del pedido';
    } finally {
      this.loading = false;
    }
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

  goToHome() {
    this.router.navigate(['/tabs/home']);
  }

  goToCatalog() {
    this.router.navigate(['/tabs/catalog']);
  }

  continueShopping() {
    this.router.navigate(['/tabs/catalog']);
  }
}
