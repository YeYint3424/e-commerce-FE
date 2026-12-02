"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { getTotals, removeItem, unitPrice, updateQuantity, useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { CartThumb, SummaryRows } from "@/components/cart-line";
import { PageSpinner } from "@/components/ui";
import { useToast } from "@/components/feedback";

const qtyBtn =
  "h-7 w-7 rounded-full border border-slate-200 text-slate-500 hover:border-gold-300 hover:text-gold-600 dark:border-neutral-700";

export default function CartPage() {
  const items = useCart();
  const auth = useAuth();
  const router = useRouter();
  const toast = useToast();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="anim-fade-up text-2xl font-bold text-slate-900 dark:text-white">Your Cart</h1>
      {items === null ? (
        <PageSpinner />
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-neutral-700">
                <ShoppingCart className="h-12 w-12 text-slate-300" />
                <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">Your cart is empty</p>
                <Link href="/products" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
                  Continue Shopping
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => {
                  const price = unitPrice(item);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <CartThumb image={item.image} name={item.name} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-neutral-100">{item.name}</p>
                        <p className="text-sm text-slate-400">{formatCurrency(price)} each</p>
                        <div className="mt-2 flex items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease ${item.name}`}
                            className={qtyBtn}
                            onClick={() =>
                              item.quantity <= 1 ? removeItem(item.id) : updateQuantity(item.id, item.quantity - 1)
                            }
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${item.name}`}
                            className={qtyBtn}
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(price * item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            removeItem(item.id);
                            toast.info("Item removed from cart");
                          }}
                          className="text-xs font-medium text-rose-500 hover:text-rose-600"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <Link
              href="/products"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gold-600 hover:text-gold-500 dark:text-gold-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Continue Shopping
            </Link>
          </div>
          {items.length > 0 && (
            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Summary</h2>
              <SummaryRows {...getTotals(items)} format={formatCurrency} />
              <button
                type="button"
                onClick={() =>
                  router.push(
                    auth.status === "authenticated" ? "/order-review" : `/login?next=${encodeURIComponent("/order-review")}`,
                  )
                }
                className="mt-6 w-full rounded-xl bg-gold-600 py-3 text-sm font-semibold text-white hover:bg-gold-500"
              >
                Proceed to Order Review
              </button>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
