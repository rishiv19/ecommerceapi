import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthComponent } from './components/auth/auth';
import { OrdersComponent } from './components/orders/orders';

import { AuthService } from './services/auth.service';
import { ProductService } from './services/product.service';
import { CartService } from './services/cart.service';
import { AnalyticsService } from './services/analytics.service';

import { Product, ProductWriteRequest } from './models/product';
import { CartItem, CartResponse } from './models/cart';
import { AnalyticsResponse } from './models/analytics';
import { AuthUser } from './models/auth';
import { getApiErrorMessage } from './utils/http-error';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, AuthComponent, OrdersComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {

  products: Product[] = [];

  cartItems: CartItem[] = [];
  cartTotal = 0;

  showCart = false;
  showOrders = false;
  showAnalytics = false;
  isCartLoading = false;
  cartError = '';
  isCheckingOut = false;

  analytics: AnalyticsResponse | null = null;
  isAnalyticsLoading = false;
  analyticsError = '';

  searchText = '';
  selectedCategory = 'All';
  sortOption = 'default';

  showModal = false;
  isEditMode = false;
  selectedProductId = 0;

  notification = '';
  notificationType: 'success' | 'error' = 'success';

  isLoading = false;
  productError = '';
  isAddingProductId: number | null = null;
  isSavingProduct = false;
  deletingProductId: number | null = null;
  removingCartItemId: number | null = null;
  private notificationTimeout: ReturnType<typeof setTimeout> | null = null;

  categories = [
    { categoryId: 1, categoryName: 'Electronics' },
    { categoryId: 2, categoryName: 'Fashion' },
    { categoryId: 3, categoryName: 'Home Appliances' },
    { categoryId: 4, categoryName: 'Books' }
  ];

  formProduct: ProductWriteRequest = {
    productName: '',
    description: '',
    price: 0,
    stock: 0,
    categoryId: 1
  };

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    public authService: AuthService,
    private cdr: ChangeDetectorRef,
    private analyticsService: AnalyticsService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  ngOnDestroy(): void {
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
    }
  }

  get user(): AuthUser | null {
    return this.authService.getUser();
  }

  get isAdmin(): boolean {
    return this.user?.role?.toLowerCase() === 'admin';
  }

  get isCustomer(): boolean {
    return this.user?.role?.toLowerCase() === 'customer';
  }

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  // LOAD PRODUCTS

  loadProducts(): void {
    this.isLoading = true;
    this.productError = '';

    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Product loading error:', error);
        this.isLoading = false;
        this.productError = getApiErrorMessage(
          error,
          'Unable to load products.'
        );
        this.cdr.detectChanges();
      }
    });
  }

  // FILTER AND SORT

  get filteredProducts(): Product[] {

    let result = this.products.filter(product => {

      const matchesSearch =
        product.productName.toLowerCase()
          .includes(this.searchText.toLowerCase());

      const matchesCategory =
        this.selectedCategory === 'All' ||
        product.categoryName === this.selectedCategory;

      return matchesSearch && matchesCategory;

    });

    if (this.sortOption === 'low-high') {
      result.sort((a, b) => a.price - b.price);
    }

    if (this.sortOption === 'high-low') {
      result.sort((a, b) => b.price - a.price);
    }

    if (this.sortOption === 'name') {
      result.sort((a, b) =>
        a.productName.localeCompare(b.productName));
    }

    return result;
  }

  // INVENTORY STATISTICS

  get totalStock(): number {
    return this.products.reduce(
      (total, product) => total + product.stock, 0);
  }

  get inventoryValue(): number {
    return this.products.reduce(
      (total, product) =>
        total + product.price * product.stock, 0);
  }

  // CART FUNCTIONS

  loadCart(): void {
    if (!this.isCustomer) {
      return;
    }
    this.isCartLoading = true;
    this.cartError = '';

    this.cartService.getCart().subscribe({
      next: (data: CartResponse) => {
        this.cartItems = data.items;
        this.cartTotal = data.total;
        this.isCartLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Cart loading error:', error);
        this.isCartLoading = false;
        this.cartError = getApiErrorMessage(error, 'Unable to load cart.');
        this.cdr.detectChanges();
      }
    });
  }

  toggleCart(): void {
    if (!this.isCustomer) {
      return;
    }
    this.showCart = true;
    this.showOrders = false;
    this.showAnalytics = false;
    this.loadCart();
  }

  openOrders(): void {
    if (!this.isCustomer && !this.isAdmin) {
      return;
    }
    this.showCart = false;
    this.showOrders = true;
    this.showAnalytics = false;
  }

  openAnalytics(): void {
    if (!this.isAdmin) {
      return;
    }
    this.showCart = false;
    this.showOrders = false;
    this.showAnalytics = true;
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    if (!this.isAdmin) {
      return;
    }
    this.isAnalyticsLoading = true;
    this.analyticsError = '';
    this.analytics = null;

    this.analyticsService.getAnalytics().subscribe({
      next: (data) => {
        this.analytics = data;
        this.isAnalyticsLoading = false;
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Analytics loading failed:', error);
        this.analyticsError = getApiErrorMessage(
          error,
          'Unable to load analytics data.'
        );
        this.isAnalyticsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  addToCart(product: Product): void {
    if (!this.isCustomer || this.isAddingProductId !== null) {
      return;
    }
    if (product.stock <= 0) {
      this.showNotification('Product is out of stock', 'error');
      return;
    }

    this.isAddingProductId = product.productId;
    this.cartService.addToCart(product.productId, 1).subscribe({
      next: () => {
        this.isAddingProductId = null;
        this.showNotification('Product added to cart successfully');
        if (this.showCart) {
          this.loadCart();
        }
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Add to cart error:', error);
        this.isAddingProductId = null;
        this.showNotification(
          getApiErrorMessage(error, 'Unable to add product to cart.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  updateQuantity(item: CartItem, quantity: number): void {
    if (!this.isCustomer || quantity < 1) {
      return;
    }

    this.cartService.updateCartItem(
      item.cartItemId,
      quantity
    ).subscribe({

      next: () => {
        this.loadCart();
      },

      error: (error: unknown) => {
        console.error('Update quantity error:', error);
        this.showNotification(
          getApiErrorMessage(error, 'Unable to update quantity.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  removeFromCart(cartItemId: number): void {
    if (!this.isCustomer || this.removingCartItemId !== null) {
      return;
    }
    this.removingCartItemId = cartItemId;
    this.cartService.removeCartItem(cartItemId).subscribe({
      next: () => {
        this.removingCartItemId = null;
        this.showNotification('Product removed from cart');
        this.loadCart();
      },
      error: (error: unknown) => {
        console.error('Remove cart item error:', error);
        this.removingCartItemId = null;
        this.showNotification(
          getApiErrorMessage(error, 'Unable to remove product.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  checkout(): void {
    if (!this.isLoggedIn || !this.isCustomer) {
      this.showNotification('Sign in as a customer to check out.', 'error');
      return;
    }
    if (this.cartItems.length === 0) {
      this.showNotification('Your cart is empty', 'error');
      return;
    }

    if (!window.confirm('Are you sure you want to place this order?')) {
      return;
    }

    this.isCheckingOut = true;
    this.cdr.detectChanges();

    this.cartService.checkout().subscribe({
      next: () => {
        this.isCheckingOut = false;
        this.cartItems = [];
        this.cartTotal = 0;
        this.showNotification('Order placed successfully!');
        this.loadProducts();
        this.cdr.detectChanges();
      },
      error: (error: unknown) => {
        console.error('Checkout error:', error);
        this.isCheckingOut = false;
        this.showNotification(
          getApiErrorMessage(error, 'Checkout failed.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  // PRODUCT MANAGEMENT

  openAddModal(): void {
    if (!this.isAdmin) {
      return;
    }
    this.isEditMode = false;
    this.selectedProductId = 0;

    this.formProduct = {
      productName: '',
      description: '',
      price: 0,
      stock: 0,
      categoryId: 1
    };

    this.showModal = true;
  }

  openEditModal(product: Product): void {
    if (!this.isAdmin) {
      return;
    }
    this.isEditMode = true;
    this.selectedProductId = product.productId;

    this.formProduct = {
      productName: product.productName,
      description: product.description ?? '',
      price: product.price,
      stock: product.stock,
      categoryId: product.categoryId
    };

    this.showModal = true;
  }

  closeModal(): void {
    this.showModal = false;
  }

  saveProduct(form: NgForm): void {
    if (!this.isAdmin) {
      return;
    }
    if (
      !this.formProduct.productName.trim() ||
      !Number.isFinite(this.formProduct.price) ||
      this.formProduct.price <= 0 ||
      !Number.isInteger(this.formProduct.stock) ||
      this.formProduct.stock < 0 ||
      form.invalid
    ) {
      form.control.markAllAsTouched();
      this.showNotification('Please enter valid product details', 'error');
      return;
    }

    this.isSavingProduct = true;
    const request = this.isEditMode
      ? this.productService.updateProduct(
          this.selectedProductId,
          this.formProduct)
      : this.productService.addProduct(this.formProduct);

    request.subscribe({
      next: () => {
        this.isSavingProduct = false;
        this.closeModal();
        this.showNotification(
          this.isEditMode
            ? 'Product updated successfully!'
            : 'Product added successfully!'
        );
        this.loadProducts();
      },
      error: (error: unknown) => {
        console.error('Save product error:', error);
        this.isSavingProduct = false;
        this.showNotification(
          getApiErrorMessage(error, 'Unable to save product.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  deleteProduct(id: number): void {
    if (!this.isAdmin || this.deletingProductId !== null) {
      return;
    }
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    this.deletingProductId = id;
    this.productService.deleteProduct(id).subscribe({
      next: () => {
        this.deletingProductId = null;
        this.showNotification('Product deleted successfully!');
        this.loadProducts();
      },
      error: (error: unknown) => {
        console.error('Delete product error:', error);
        this.deletingProductId = null;
        this.showNotification(
          getApiErrorMessage(error, 'Unable to delete product.'),
          'error'
        );
        this.cdr.detectChanges();
      }
    });
  }

  onProductImageError(product: Product): void {
    product.imageUrl = null;
  }

  // NOTIFICATIONS

  showNotification(
    message: string,
    type: 'success' | 'error' = 'success'
  ): void {
    if (this.notificationTimeout) {
      clearTimeout(this.notificationTimeout);
    }
    this.notification = message;
    this.notificationType = type;
    this.cdr.detectChanges();
    this.notificationTimeout = setTimeout(() => {
      this.notification = '';
      this.notificationTimeout = null;
      this.cdr.detectChanges();
    }, 3000);
  }

  // LOGOUT

  logout(): void {

    this.authService.logout();

    this.cartItems = [];
    this.cartTotal = 0;
    this.showCart = false;
    this.showOrders = false;
    this.showAnalytics = false;

  }

}