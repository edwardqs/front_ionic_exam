import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Category {
  id: number;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id?: number;
  name: string;
  description?: string;
  price: number;
  stock: number;
  sku: string;
  category_id: number;
  category?: Category;
  images?: string[];
  weight?: number;
  specifications?: any;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'admin' | 'customer';
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface OrderItem {
  id?: number;
  product_id: number;
  product: Product;
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
}

export interface Order {
  id?: number;
  order_number: string;
  user_id: number;
  user?: User;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  tax: number;
  shipping_cost: number;
  total: number;
  shipping_address: any;
  billing_address?: any;
  notes?: string;
  items?: OrderItem[];
  shipped_at?: string;
  delivered_at?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateOrderRequest {
  items: Array<{
    product_id: number;
    quantity: number;
    price?: number;
  }>;
  shipping_address: {
    street: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  billing_address?: {
    street: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
  notes?: string;
  subtotal?: number;
  tax?: number;
  tax_rate?: number;
  shipping_cost?: number;
  total?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message?: string;
  data: T[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    has_more_pages: boolean;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = environment.apiUrl;
  private token: string | null = null;

  constructor(private http: HttpClient) {
    this.token = localStorage.getItem('auth_token');
  }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });

    if (this.token) {
      headers = headers.set('Authorization', `Bearer ${this.token}`);
      console.log('ApiService - getHeaders - Authorization header set with token');
    } else {
      console.log('ApiService - getHeaders - No token available, no Authorization header');
    }

    return headers;
  }

  setToken(token: string): void {
    console.log('ApiService - setToken - Setting token:', token ? 'Token exists' : 'No token');
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  removeToken(): void {
    this.token = null;
    localStorage.removeItem('auth_token');
  }

  // Authentication endpoints
  register(userData: { name: string; email: string; password: string; password_confirmation: string; phone?: string; address?: string; role?: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, userData, { headers: this.getHeaders() });
  }

  login(credentials: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, credentials, { headers: this.getHeaders() });
  }

  logout(): Observable<ApiResponse<any>> {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/auth/logout`, {}, { headers: this.getHeaders() });
  }

  getProfile(): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/auth/profile`, { headers: this.getHeaders() });
  }

  updateProfile(profileData: { name: string; phone?: string; address?: string }): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/auth/profile`, profileData, { headers: this.getHeaders() });
  }

  // Public endpoints (no authentication required)
  getCategories(): Observable<ApiResponse<Category[]>> {
    return this.http.get<ApiResponse<Category[]>>(`${this.apiUrl}/public/categories`, { headers: this.getHeaders() });
  }

  getProducts(page: number = 1, perPage: number = 10, sortBy: string = 'name', sortOrder: string = 'asc', search?: string, categoryId?: number): Observable<PaginatedResponse<Product>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString())
      .set('sort_by', sortBy)
      .set('sort_order', sortOrder);

    if (search && search.trim()) {
      params = params.set('search', search.trim());
    }

    if (categoryId) {
      params = params.set('category_id', categoryId.toString());
    }

    return this.http.get<PaginatedResponse<Product>>(`${this.apiUrl}/public/products`, { 
      headers: this.getHeaders(),
      params 
    });
  }

  getProductsByCategory(categoryId: number, page: number = 1, perPage: number = 10): Observable<PaginatedResponse<Product>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString());

    return this.http.get<PaginatedResponse<Product>>(`${this.apiUrl}/public/products/category/${categoryId}`, { 
      headers: this.getHeaders(),
      params 
    });
  }

  // Protected endpoints (authentication required)
  
  // Products CRUD
  createProduct(productData: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(`${this.apiUrl}/products`, productData, { headers: this.getHeaders() });
  }

  getProduct(id: number): Observable<ApiResponse<Product>> {
    return this.http.get<ApiResponse<Product>>(`${this.apiUrl}/public/products/${id}`, { headers: this.getHeaders() });
  }

  updateProduct(id: number, productData: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.put<ApiResponse<Product>>(`${this.apiUrl}/products/${id}`, productData, { headers: this.getHeaders() });
  }

  deleteProduct(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/products/${id}`, { headers: this.getHeaders() });
  }

  // Categories CRUD
  createCategory(categoryData: Partial<Category>): Observable<ApiResponse<Category>> {
    return this.http.post<ApiResponse<Category>>(`${this.apiUrl}/categories`, categoryData, { headers: this.getHeaders() });
  }

  getCategory(id: number): Observable<ApiResponse<Category>> {
    return this.http.get<ApiResponse<Category>>(`${this.apiUrl}/categories/${id}`, { headers: this.getHeaders() });
  }

  updateCategory(id: number, categoryData: Partial<Category>): Observable<ApiResponse<Category>> {
    return this.http.put<ApiResponse<Category>>(`${this.apiUrl}/categories/${id}`, categoryData, { headers: this.getHeaders() });
  }

  deleteCategory(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/categories/${id}`, { headers: this.getHeaders() });
  }

  // Orders methods
  createOrder(orderData: CreateOrderRequest): Observable<ApiResponse<Order>> {
    return this.http.post<ApiResponse<Order>>(`${this.apiUrl}/orders`, orderData, { headers: this.getHeaders() });
  }

  getMyOrders(page: number = 1, perPage: number = 10): Observable<PaginatedResponse<Order>> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString());

    return this.http.get<PaginatedResponse<Order>>(`${this.apiUrl}/orders/my-orders`, { 
      headers: this.getHeaders(),
      params 
    });
  }

  getOrder(id: number): Observable<ApiResponse<Order>> {
    return this.http.get<ApiResponse<Order>>(`${this.apiUrl}/orders/${id}`, { headers: this.getHeaders() });
  }

  cancelOrder(id: number): Observable<ApiResponse<Order>> {
    return this.http.put<ApiResponse<Order>>(`${this.apiUrl}/orders/${id}/cancel`, {}, { headers: this.getHeaders() });
  }

  // Admin methods for order management
  getAllOrders(page: number = 1, perPage: number = 10, status?: string): Observable<PaginatedResponse<Order>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString());
    
    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<PaginatedResponse<Order>>(`${this.apiUrl}/orders`, { 
      headers: this.getHeaders(),
      params 
    });
  }

  updateOrderStatus(id: number, status: string): Observable<ApiResponse<Order>> {
    return this.http.put<ApiResponse<Order>>(`${this.apiUrl}/orders/${id}`, { status }, { headers: this.getHeaders() });
  }

  // User management methods
  getUsers(page: number = 1, perPage: number = 15, sortBy: string = 'created_at', sortOrder: string = 'desc', search?: string, role?: string, isActive?: boolean): Observable<PaginatedResponse<User>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('per_page', perPage.toString())
      .set('sort_by', sortBy)
      .set('sort_order', sortOrder);

    if (search) {
      params = params.set('search', search);
    }

    if (role) {
      params = params.set('role', role);
    }

    if (isActive !== undefined) {
      params = params.set('is_active', isActive.toString());
    }

    return this.http.get<PaginatedResponse<User>>(`${this.apiUrl}/users`, { headers: this.getHeaders(), params });
  }

  getUser(id: number): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${this.apiUrl}/users/${id}`, { headers: this.getHeaders() });
  }

  updateUser(id: number, userData: Partial<User>): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/users/${id}`, userData, { headers: this.getHeaders() });
  }

  deleteUser(id: number): Observable<ApiResponse<any>> {
    return this.http.delete<ApiResponse<any>>(`${this.apiUrl}/users/${id}`, { headers: this.getHeaders() });
  }

  toggleUserStatus(id: number): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/users/${id}/toggle-status`, {}, { headers: this.getHeaders() });
  }

  getUserStatistics(): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/users/statistics`, { headers: this.getHeaders() });
  }
}