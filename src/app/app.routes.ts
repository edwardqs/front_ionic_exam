import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.page').then( m => m.LoginPage)
  },
  {
    path: 'register',
    loadComponent: () => import('./auth/register/register.page').then( m => m.RegisterPage)
  },
  {
    path: 'tabs',
    loadComponent: () => import('./shared/components/tabs/tabs.component').then(m => m.TabsComponent),
    canActivate: [AuthGuard],
    children: [
      {
        path: 'home',
        loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'products',
        loadComponent: () => import('./products/products/products.page').then( m => m.ProductsPage),
      },
      {
        path: 'catalog',
        loadComponent: () => import('./products/product-catalog/product-catalog.page').then( m => m.ProductCatalogPage),
      },
      {
        path: 'categories',
        loadComponent: () => import('./categories/categories/categories.page').then( m => m.CategoriesPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./profile/profile/profile.page').then( m => m.ProfilePage),
      },
      {
        path: 'order-history',
        loadComponent: () => import('./orders/order-history/order-history.page').then( m => m.OrderHistoryPage),
      },
      {
        path: 'admin-orders',
        loadComponent: () => import('./orders/admin-orders/admin-orders.page').then( m => m.AdminOrdersPage),
        canActivate: [AdminGuard],
      },
      {
        path: 'users',
        loadComponent: () => import('./users/users/users.page').then( m => m.UsersPage),
        canActivate: [AdminGuard],
      },
      {
        path: '',
        redirectTo: '/tabs/home',
        pathMatch: 'full',
      },
    ]
  },
  {
    path: 'products',
    children: [
      {
        path: 'catalog',
        loadComponent: () => import('./products/product-catalog/product-catalog.page').then( m => m.ProductCatalogPage),
        canActivate: [AuthGuard]
      }
    ]
  },
  {
    path: 'product-form',
    loadComponent: () => import('./products/product-form/product-form.page').then( m => m.ProductFormPage),
    canActivate: [AdminGuard]
  },
  {
    path: 'category-form',
    loadComponent: () => import('./categories/category-form/category-form.page').then( m => m.CategoryFormPage),
    canActivate: [AdminGuard]
  },
  {
    path: 'checkout',
    loadComponent: () => import('./checkout/checkout.page').then( m => m.CheckoutPage),
    canActivate: [AuthGuard]
  },
  {
    path: 'orders/confirmation',
    loadComponent: () => import('./orders/order-confirmation/order-confirmation.page').then( m => m.OrderConfirmationPage),
    canActivate: [AuthGuard]
  },
  {
    path: 'users',
    loadComponent: () => import('./users/users/users.page').then( m => m.UsersPage),
    canActivate: [AdminGuard]
  },
  {
    path: 'user-form',
    loadComponent: () => import('./users/user-form/user-form.page').then( m => m.UserFormPage),
    canActivate: [AdminGuard]
  },
];
