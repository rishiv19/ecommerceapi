import { TestBed } from '@angular/core/testing';
import {
  provideHttpClient
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { ProductWriteRequest } from '../models/product';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ProductService
      ]
    });

    service = TestBed.inject(ProductService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads products from the catalog endpoint', () => {
    service.getProducts().subscribe((products) => {
      expect(products).toEqual([]);
    });

    const request = httpTestingController.expectOne(
      'https://localhost:7253/api/products'
    );
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('sends product details when creating a product', () => {
    const product: ProductWriteRequest = {
      productName: 'Test product',
      description: 'Test description',
      price: 12.5,
      stock: 3,
      categoryId: 1
    };

    service.addProduct(product).subscribe();

    const request = httpTestingController.expectOne(
      'https://localhost:7253/api/products'
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(product);
    request.flush({});
  });
});
