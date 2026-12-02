export type Role = "CUSTOMER" | "STAFF" | "HR" | "ADMIN" | "DEFAULT_ADMIN";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: Role;
  phone?: string;
  address?: string;
  status?: "ACTIVE" | "INACTIVE";
}

export interface Category {
  _id: string;
  name: string;
  status?: string;
}

export interface Product {
  _id: string;
  name: string;
  description?: string;
  price: number;
  discountPrice?: number | null;
  stock: number;
  images?: string[];
  category?: Category | string | null;
  status?: string;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "COMPLETED"
  | "CANCELLED"
  | "PAYMENT_FAILED";

export interface Payment {
  _id: string;
  order: string | Order;
  methodType: "COD" | "QR" | "BANK" | string;
  status: string;
}

export interface Order {
  _id: string;
  status: OrderStatus;
  items: { product: string; productName?: string; quantity: number; unitPrice?: number; subtotal?: number }[];
  total: number;
  paymentId?: string | Payment | null;
}

export interface PaymentOption {
  _id: string;
  name: string;
  type: "COD" | "QR" | "BANK" | string;
  description?: string;
  accountInfo?: string;
  qrImage?: string;
}

export interface VoucherItem {
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Voucher {
  voucherId: string;
  orderId: string;
  orderStatus: OrderStatus;
  createdAt: string;
  customer: { name?: string; email?: string; phone?: string; address?: string };
  items: VoucherItem[];
  subtotal: number;
  total: number;
  paymentMethod: { name: string; type: string; status: string } | null;
  changeNotes?: { reason?: string; createdAt: string }[];
}

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  isRead: boolean;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: Pagination;
}
