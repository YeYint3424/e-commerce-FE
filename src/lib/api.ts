import { buildQuery, request, requestBlob, requestForm } from "./http";
import type {
  AppNotification,
  Category,
  Order,
  Payment,
  PaymentOption,
  Product,
  User,
  Voucher,
} from "./types";

type Params = Record<string, string | number | undefined | null>;

export const authApi = {
  register: (payload: { name: string; email: string; password: string; phone?: string; address?: string }) =>
    request<{ token: string; user: User }>("/auth/customer/register", { method: "POST", body: payload }),
  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: User }>("/auth/customer/login", { method: "POST", body: payload }),
  me: () => request<{ user: User }>("/auth/me"),
};

export const categoriesApi = {
  list: (params: Params = {}) => request<{ categories: Category[] }>(`/categories${buildQuery(params)}`),
};

export const productsApi = {
  list: (params: Params = {}) => request<{ products: Product[] }>(`/products${buildQuery(params)}`),
  get: (id: string) => request<{ product: Product }>(`/products/${id}`),
};

export const ordersApi = {
  create: (payload: { items: { productId: string; quantity: number }[]; shippingInfo: object }) =>
    request<{ order: Order }>("/orders", { method: "POST", body: payload }),
  get: (id: string) => request<{ order: Order }>(`/orders/${id}`),
  cancel: (id: string, reason?: string) =>
    request<{ order: Order }>(`/orders/${id}/cancel`, { method: "PATCH", body: { reason } }),
};

export const paymentsApi = {
  listOptions: (params: Params = {}) =>
    request<{ paymentOptions: PaymentOption[] }>(`/payment-options${buildQuery(params)}`),
  create: (payload: { orderId: string; paymentOptionId: string }) =>
    request<{ payment: Payment; requiresProof: boolean }>("/payments", { method: "POST", body: payload }),
  get: (id: string) => request<{ payment: Payment }>(`/payments/${id}`),
  uploadProof: (id: string, file: File) => {
    const form = new FormData();
    form.append("proofImage", file);
    return requestForm<{ payment: Payment }>(`/payments/${id}/proof`, form);
  },
};

export const profileApi = {
  get: () => request<{ user: User }>("/profile"),
  update: (payload: Partial<Pick<User, "name" | "phone" | "address">>) =>
    request<{ user: User }>("/profile", { method: "PUT", body: payload }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<null>("/profile/password", { method: "PATCH", body: payload }),
};

export const vouchersApi = {
  list: (params: Params = {}) => request<{ vouchers: Voucher[] }>(`/vouchers${buildQuery(params)}`),
  get: (id: string) => request<{ voucher: Voucher }>(`/vouchers/${id}`),
  async downloadPdf(id: string) {
    const blob = await requestBlob(`/vouchers/${id}/pdf`);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `voucher-${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export const notificationsApi = {
  list: (params: Params = {}) =>
    request<{ notifications: AppNotification[] }>(`/notifications${buildQuery(params)}`),
  unreadCount: () => request<{ unreadCount: number }>("/notifications/unread-count"),
  markAsRead: (id: string) => request<unknown>(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllAsRead: () => request<unknown>("/notifications/read-all", { method: "PATCH" }),
};
