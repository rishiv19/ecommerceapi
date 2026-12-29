import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { OrdersComponent } from './orders';

describe('OrdersComponent', () => {
  let component: OrdersComponent;
  let fixture: ComponentFixture<OrdersComponent>;
  let currentRole = 'customer';
  let getOrders: ReturnType<typeof vi.fn>;
  let getAllOrdersForAdmin: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    currentRole = 'customer';
    getOrders = vi.fn(() => of([]));
    getAllOrdersForAdmin = vi.fn(() => of([]));

    await TestBed.configureTestingModule({
      imports: [OrdersComponent],
      providers: [
        {
          provide: AuthService,
          useValue: { getUser: () => ({ role: currentRole }) }
        },
        {
          provide: OrderService,
          useValue: { getOrders, getAllOrdersForAdmin }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OrdersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads personal orders for customers', () => {
    expect(component).toBeTruthy();
    expect(getOrders).toHaveBeenCalledOnce();
    expect(getAllOrdersForAdmin).not.toHaveBeenCalled();
  });

  it('loads all orders for admins', () => {
    currentRole = 'admin';
    component.loadOrders();

    expect(getAllOrdersForAdmin).toHaveBeenCalledOnce();
  });
});
