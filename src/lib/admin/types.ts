import type { OrderStatus, Role, User } from "../types";

export type ActiveStatus = "ACTIVE" | "INACTIVE";

export interface Account extends User {
  status: ActiveStatus;
  createdAt: string;
}

export interface AdminCategory {
  _id: string;
  name: string;
  description?: string;
  status: ActiveStatus;
  productCount?: number;
  createdAt: string;
}

export interface AdminProduct {
  _id: string;
  name: string;
  sku?: string;
  description?: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  images?: string[];
  category?: { _id: string; name: string } | null;
  status: ActiveStatus;
  createdAt: string;
}

export type PaymentType = "COD" | "QR" | "BANK";

export interface AdminPaymentOption {
  _id: string;
  name: string;
  type: PaymentType;
  description?: string;
  accountInfo?: string;
  qrImage?: string;
  status: ActiveStatus;
  createdAt: string;
}

export type PaymentStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface AdminPayment {
  _id: string;
  order: string | { _id: string };
  methodName: string;
  methodType: PaymentType;
  amount: number;
  status: PaymentStatus;
  proofImage?: string;
  rejectionReason?: string;
}

export interface AdminOrderItem {
  product: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface AdminOrder {
  _id: string;
  status: OrderStatus;
  customer?: { _id: string; name: string; email: string } | null;
  shippingInfo: { name: string; phone: string; address: string };
  items: AdminOrderItem[];
  subtotal: number;
  total: number;
  paymentId?: AdminPayment | null;
  editHistory?: { reason?: string; createdAt: string }[];
  cancelReason?: string;
  createdAt: string;
}

export interface DashboardData {
  summary: {
    totalSales: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    todayOrdersCount: number;
  };
  salesByDay: { date: string; total: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  topProducts: { productName: string; totalRevenue: number }[];
  salesByCategory: { categoryName: string; totalRevenue: number }[];
  recentOrders: {
    orderId: string;
    customerName: string;
    total: number;
    paymentStatus: PaymentStatus | null;
    status: OrderStatus;
    createdAt: string;
  }[];
}

export type { Role };
