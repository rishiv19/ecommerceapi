export interface BestSellingProduct {
  productName: string;
  totalSold: number;
  revenue: number;
}

export interface RecentOrder {
  orderId: number;
  orderDate: string;
  totalAmount: number;
  orderStatus: string;
}

export interface AnalyticsResponse {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  bestSellingProducts: BestSellingProduct[];
  recentOrders: RecentOrder[];
}
