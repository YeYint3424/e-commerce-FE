import { adminSession } from "../auth";
import { buildQuery, createHttpClient } from "../http";
import type { AppNotification, Role, User } from "../types";
import type {
  Account,
  ActiveStatus,
  AdminCategory,
  AdminOrder,
  AdminPayment,
  AdminPaymentOption,
  AdminProduct,
  DashboardData,
} from "./types";

// Every admin call authenticates with the staff session, not the customer one.
const { request, requestForm } = createHttpClient(adminSession);

type Params = Record<string, string | number | undefined | null>;

export const adminAuthApi = {
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/admin/login", { method: "POST", body: payload }),
};

export const adminProfileApi = {
  get: () => request<{ user: User }>("/profile"),
  update: (payload: { name: string; phone: string; address: string }) =>
    request<{ user: User }>("/profile", { method: "PUT", body: payload }),
};

export const dashboardApi = {
  get: (params: Params = {}) => request<DashboardData>(`/dashboard${buildQuery(params)}`),
};

export const accountsApi = {
  list: (params: Params = {}) => request<{ accounts: Account[] }>(`/accounts${buildQuery(params)}`),
  get: (id: string) => request<{ account: Account }>(`/accounts/${id}`),
  create: (payload: Record<string, string>) =>
    request<{ account: Account }>("/accounts", { method: "POST", body: payload }),
  update: (id: string, payload: Record<string, string>) =>
    request<{ account: Account }>(`/accounts/${id}`, { method: "PUT", body: payload }),
  changeRole: (id: string, role: Role) =>
    request<{ account: Account }>(`/accounts/${id}/role`, { method: "PATCH", body: { role } }),
  changeStatus: (id: string, status: ActiveStatus) =>
    request<{ account: Account }>(`/accounts/${id}/status`, { method: "PATCH", body: { status } }),
  remove: (id: string) => request<null>(`/accounts/${id}`, { method: "DELETE" }),
};

export const adminCategoriesApi = {
  list: (params: Params = {}) => request<{ categories: AdminCategory[] }>(`/categories${buildQuery(params)}`),
  get: (id: string) => request<{ category: AdminCategory }>(`/categories/${id}`),
  create: (payload: Record<string, string>) =>
    request<{ category: AdminCategory }>("/categories", { method: "POST", body: payload }),
  update: (id: string, payload: Record<string, string>) =>
    request<{ category: AdminCategory }>(`/categories/${id}`, { method: "PUT", body: payload }),
  remove: (id: string) => request<null>(`/categories/${id}`, { method: "DELETE" }),
};

export const adminProductsApi = {
  list: (params: Params = {}) => request<{ products: AdminProduct[] }>(`/products${buildQuery(params)}`),
  get: (id: string) => request<{ product: AdminProduct }>(`/products/${id}`),
  create: (form: FormData) => requestForm<{ product: AdminProduct }>("/products", form),
  update: (id: string, form: FormData) => requestForm<{ product: AdminProduct }>(`/products/${id}`, form, "PUT"),
  remove: (id: string) => request<null>(`/products/${id}`, { method: "DELETE" }),
};

export const adminPaymentOptionsApi = {
  list: (params: Params = {}) =>
    request<{ paymentOptions: AdminPaymentOption[] }>(`/payment-options${buildQuery(params)}`),
  get: (id: string) => request<{ paymentOption: AdminPaymentOption }>(`/payment-options/${id}`),
  create: (form: FormData) => requestForm<{ paymentOption: AdminPaymentOption }>("/payment-options", form),
  update: (id: string, form: FormData) =>
    requestForm<{ paymentOption: AdminPaymentOption }>(`/payment-options/${id}`, form, "PUT"),
  changeStatus: (id: string, status: ActiveStatus) =>
    request<{ paymentOption: AdminPaymentOption }>(`/payment-options/${id}/status`, {
      method: "PATCH",
      body: { status },
    }),
  remove: (id: string) => request<null>(`/payment-options/${id}`, { method: "DELETE" }),
};

export const adminOrdersApi = {
  list: (params: Params = {}) => request<{ orders: AdminOrder[] }>(`/orders${buildQuery(params)}`),
  get: (id: string) => request<{ order: AdminOrder }>(`/orders/${id}`),
  changeStatus: (id: string, status: string, reason?: string) =>
    request<{ order: AdminOrder }>(`/orders/${id}/status`, { method: "PATCH", body: { status, reason } }),
  edit: (id: string, payload: { items: { productId: string; quantity: number }[]; reason: string }) =>
    request<{ order: AdminOrder }>(`/orders/${id}`, { method: "PUT", body: payload }),
};

export const adminPaymentsApi = {
  get: (id: string) => request<{ payment: AdminPayment }>(`/payments/${id}`),
  verify: (id: string) => request<{ payment: AdminPayment }>(`/payments/${id}/verify`, { method: "PATCH" }),
  reject: (id: string, reason: string) =>
    request<{ payment: AdminPayment }>(`/payments/${id}/reject`, { method: "PATCH", body: { reason } }),
};

export const adminNotificationsApi = {
  list: (params: Params = {}) =>
    request<{ notifications: AppNotification[] }>(`/notifications${buildQuery(params)}`),
  unreadCount: () => request<{ unreadCount: number }>("/notifications/unread-count"),
  markAsRead: (id: string) => request<unknown>(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllAsRead: () => request<unknown>("/notifications/read-all", { method: "PATCH" }),
};
