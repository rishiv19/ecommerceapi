import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { App } from './app';
import { AnalyticsService } from './services/analytics.service';
import { AuthService } from './services/auth.service';
import { CartService } from './services/cart.service';
import { ProductService } from './services/product.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: ProductService,
          useValue: { getProducts: vi.fn(() => of([])) }
        },
        {
          provide: CartService,
          useValue: { getCart: vi.fn(() => of({ items: [], total: 0 })) }
        },
        {
          provide: AuthService,
          useValue: {
            getUser: vi.fn(() => null),
            isLoggedIn: vi.fn(() => false),
            logout: vi.fn()
          }
        },
        {
          provide: AnalyticsService,
          useValue: { getAnalytics: vi.fn(() => of(null)) }
        }
      ]
    }).compileComponents();
  });

  it('creates the application and displays authentication while signed out', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(fixture.componentInstance).toBeTruthy();
    expect(fixture.nativeElement.querySelector('app-auth')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.dashboard')).toBeNull();
  });
});
