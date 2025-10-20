import { Component, OnInit } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonSpinner, IonItem, IonLabel } from '@ionic/angular/standalone';
import { ApiService, Category, Product } from '../services/api.service';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonSpinner, IonItem, IonLabel, CommonModule],
})
export class HomePage implements OnInit {
  categories: Category[] = [];
  products: Product[] = [];
  featuredProducts: Product[] = [];
  loading = false;

  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadData();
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
        this.featuredProducts = this.products.slice(0, 6); // Show first 6 as featured
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      this.loading = false;
    }
  }
}
