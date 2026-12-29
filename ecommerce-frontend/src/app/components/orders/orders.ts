import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { Order, OrderStatus } from '../../models/order';
import { AuthUser } from '../../models/auth';
import { getApiErrorMessage } from '../../utils/http-error';

@Component({
  selector: 'app-orders',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  templateUrl: './orders.html',
  styleUrl: './orders.css'
})
export class OrdersComponent implements OnInit {

  orders: Order[] = [];
  isLoading = false;
  errorMessage = '';
  statusMessage = '';
  statusMessageType: 'success' | 'error' = 'success';
  isUpdatingOrderId: number | null = null;

  constructor(
    private orderService: OrderService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  get user(): AuthUser | null {
    return this.authService.getUser();
  }

  get isAdmin(): boolean {
    return this.user?.role?.toLowerCase() === 'admin';
  }

  get isCustomer(): boolean {
    return this.user?.role?.toLowerCase() === 'customer';
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.errorMessage = '';

    if (!this.isAdmin && !this.isCustomer) {
      this.isLoading = false;
      this.errorMessage = 'Sign in to view orders.';
      this.cdr.markForCheck();
      return;
    }

    const request = this.isAdmin
      ? this.orderService.getAllOrdersForAdmin()
      : this.orderService.getOrders();

    request.subscribe({
      next: (data) => {
        this.orders = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: unknown) => {
        console.error('Order loading failed:', error);
        this.errorMessage = getApiErrorMessage(
          error,
          'Unable to load orders.'
        );
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  onStatusChange(orderId: number, event: Event): void {
    if (
      this.isAdmin &&
      event.target instanceof HTMLSelectElement &&
      this.isOrderStatus(event.target.value)
    ) {
      this.updateStatus(orderId, event.target.value);
    }
  }

  updateStatus(orderId: number, status: OrderStatus): void {
    if (!this.isAdmin || this.isUpdatingOrderId !== null) {
      return;
    }

    this.isUpdatingOrderId = orderId;
    this.statusMessage = '';
    this.orderService.updateOrderStatus(orderId, status).subscribe({
      next: () => {
        this.isUpdatingOrderId = null;
        this.statusMessage = 'Order status updated successfully.';
        this.statusMessageType = 'success';
        this.cdr.markForCheck();
        this.loadOrders();
      },
      error: (error: unknown) => {
        console.error('Status update failed:', error);
        this.isUpdatingOrderId = null;
        this.statusMessage = getApiErrorMessage(
          error,
          'Unable to update order status.'
        );
        this.statusMessageType = 'error';
        this.cdr.markForCheck();
        this.loadOrders();
      }
    });
  }

  private isOrderStatus(status: string): status is OrderStatus {
    return [
      'Pending',
      'Processing',
      'Shipped',
      'Delivered',
      'Cancelled'
    ].includes(status);
  }
}