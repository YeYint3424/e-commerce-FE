import { useSyncExternalStore } from "react";
import type { Product } from "./types";
import { createStorageStore } from "./storage-store";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  discountPrice: number | null;
  image: string | null;
  stock: number;
  quantity: number;
}

const EMPTY: CartItem[] = [];

const store = createStorageStore<CartItem[]>("ecom.cart", (raw) => {
  if (!raw) return EMPTY;
  try {
    const items = JSON.parse(raw);
    return Array.isArray(items) ? items : EMPTY;
  } catch {
    return EMPTY;
  }
});

function read(): CartItem[] {
  return store.getSnapshot().map((item) => ({ ...item }));
}

function write(items: CartItem[]) {
  store.write(JSON.stringify(items));
}

function maxQty(stock: number) {
  return typeof stock === "number" && stock >= 0 ? stock : Infinity;
}

export function unitPrice(item: { price: number; discountPrice?: number | null }) {
  return item.discountPrice !== null && item.discountPrice !== undefined ? item.discountPrice : item.price;
}

export function productToCartItem(product: Product): Omit<CartItem, "quantity"> {
  return {
    id: product._id,
    name: product.name,
    price: product.price,
    discountPrice: product.discountPrice ?? null,
    image: product.images?.[0] ?? null,
    stock: product.stock,
  };
}

export function addItem(product: Omit<CartItem, "quantity">, quantity = 1) {
  const items = read();
  const existing = items.find((i) => i.id === product.id);
  const max = maxQty(product.stock);
  if (existing) {
    existing.quantity = Math.max(1, Math.min(existing.quantity + quantity, max));
    existing.stock = product.stock;
    existing.price = product.price;
    existing.discountPrice = product.discountPrice ?? null;
  } else {
    items.push({ ...product, quantity: Math.max(1, Math.min(quantity, max)) });
  }
  write(items);
}

export function updateQuantity(id: string, quantity: number) {
  const items = read();
  const item = items.find((i) => i.id === id);
  if (!item) return;
  item.quantity = Math.max(1, Math.min(quantity, maxQty(item.stock)));
  write(items);
}

export function removeItem(id: string) {
  write(read().filter((i) => i.id !== id));
}

export function clearCart() {
  write([]);
}

export function getTotals(items: CartItem[]) {
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0);
  return { totalItems, subtotal, total: subtotal };
}

/** `null` until the cart has been read from localStorage on the client. */
export function useCart(): CartItem[] | null {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => null);
}
