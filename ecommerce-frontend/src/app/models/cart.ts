export interface CartItem {
  cartItemId: number;
  productId: number;
  productName: string;
  price: number;
  quantity: number;
  subTotal: number;
}

export interface CartResponse {
  items: CartItem[];
  total: number;
}
