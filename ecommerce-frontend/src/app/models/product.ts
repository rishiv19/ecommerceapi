export interface Product {
  productId: number;
  productName: string;
  description: string | null;
  price: number;
  stock: number;
  categoryId: number;
  categoryName: string;
  imageUrl: string | null;
}

export interface ProductWriteRequest {
  productName: string;
  description: string;
  price: number;
  stock: number;
  categoryId: number;
}