import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Product, ProductWriteRequest } from '../models/product';

@Injectable({
  providedIn: 'root',
})
export class ProductService {

  private apiUrl = 'https://localhost:7253/api/products';

  constructor(private http: HttpClient) {}

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.apiUrl);
  }

  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.apiUrl}/${id}`);
  }

  addProduct(product: ProductWriteRequest): Observable<unknown> {
    return this.http.post(this.apiUrl, product);
  }

  updateProduct(id: number, product: ProductWriteRequest): Observable<string> {
    return this.http.put(
      `${this.apiUrl}/${id}`,
      product,
      { responseType: 'text' }
    );
  }

  deleteProduct(id: number): Observable<string> {
    return this.http.delete(
      `${this.apiUrl}/${id}`,
      { responseType: 'text' }
    );
  }
}