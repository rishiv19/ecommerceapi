import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { CartResponse } from '../models/cart';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = 'https://localhost:7253/api';

  constructor(private http: HttpClient) {}

  getCart(): Observable<CartResponse> {
    return this.http.get<CartResponse>(`${this.apiUrl}/cart`);
  }

  addToCart(productId: number, quantity: number = 1): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/cart`, {
      productId,
      quantity
    });
  }

  updateCartItem(cartItemId: number, quantity: number): Observable<unknown> {
    return this.http.put(`${this.apiUrl}/cart/${cartItemId}`, {
      quantity
    });
  }

  removeCartItem(cartItemId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/cart/${cartItemId}`);
  }

  checkout(): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/orders/checkout`, {});
  }

}
