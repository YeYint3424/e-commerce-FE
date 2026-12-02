"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle, ShoppingCart } from "lucide-react";
import { ordersApi, profileApi } from "@/lib/api";
import { updateCachedUser } from "@/lib/auth";
import { clearCart, getTotals, unitPrice, useCart } from "@/lib/cart";
import { formatCurrency } from "@/lib/format";
import type { Order } from "@/lib/types";
import { CartThumb, SummaryRows } from "@/components/cart-line";
import { FieldError, PageSpinner, inputClass, useRequireAuth } from "@/components/ui";
import { useToast } from "@/components/feedback";

const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const labelCls = "mb-1 block text-sm font-medium text-slate-700 dark:text-neutral-300";
const groupTitle = "text-sm font-bold tracking-wide text-slate-400 uppercase dark:text-neutral-500";
const checkboxRow = "mt-2 flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-neutral-300";
const checkbox =
  "h-4 w-4 shrink-0 rounded border-slate-300 text-gold-600 focus:ring-2 focus:ring-gold-200 dark:border-neutral-600 dark:bg-neutral-800";

export default function OrderReviewPage() {
  const auth = useRequireAuth();
  const items = useCart();
  const toast = useToast();

  const [shipping, setShipping] = useState({ name: "", phone: "", address: "" });
  const [savePhone, setSavePhone] = useState(false);
  const [saveAddress, setSaveAddress] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const prefilled = useRef(false);

  const authed = auth.status === "authenticated";

  useEffect(() => {
    if (!authed || prefilled.current) return;
    prefilled.current = true;
    profileApi
      .get()
      .then(({ data: { user } }) =>
        setShipping({ name: user.name ?? "", phone: user.phone ?? "", address: user.address ?? "" }),
      )
      .catch(() => toast.error("Could not load your profile details"));
  }, [authed, toast]);

  if (!authed || items === null) return <PageSpinner />;

  async function placeOrder() {
    if (submitting || !items) return;
    const info = { name: shipping.name.trim(), phone: shipping.phone.trim(), address: shipping.address.trim() };

    const nextErrors: Record<string, string> = {};
    if (!info.name) nextErrors.name = "Name is required";
    if (!info.phone) nextErrors.phone = "Phone is required";
    else if (!PHONE_RE.test(info.phone)) nextErrors.phone = "Enter a valid phone number";
    if (!info.address) nextErrors.address = "Address is required";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    let order: Order;
    try {
      const res = await ordersApi.create({
        items: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
        shippingInfo: info,
      });
      order = res.data.order;
    } catch (err) {
      toast.error((err as Error).message || "Failed to place order");
      setSubmitting(false);
      return;
    }

    setPlacedOrder(order);
    clearCart();
    toast.success("Order placed successfully");

    const updates: { phone?: string; address?: string } = {};
    if (savePhone) updates.phone = info.phone;
    if (saveAddress) updates.address = info.address;
    if (Object.keys(updates).length) {
      try {
        const res = await profileApi.update(updates);
        updateCachedUser(res.data.user);
        toast.success("Your profile was updated with the new details");
      } catch {
        toast.error("Order placed, but we could not update your saved profile details.");
      }
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="anim-fade-up text-2xl font-bold text-slate-900 dark:text-white">Order Review</h1>

      {placedOrder ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 py-16 text-center dark:border-emerald-800 dark:bg-emerald-950/40">
          <CheckCircle className="h-12 w-12 text-emerald-500" />
          <p className="text-lg font-semibold text-emerald-800 dark:text-emerald-200">Order placed successfully</p>
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            Order #{placedOrder._id} - Status: {placedOrder.status}
          </p>
          <p className="max-w-md text-sm text-emerald-600 dark:text-emerald-300">
            Your order status is PENDING. Continue to select a payment method to complete your order.
          </p>
          <Link
            href={`/payment?orderId=${encodeURIComponent(placedOrder._id)}`}
            className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
          >
            Continue to Payment
          </Link>
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-neutral-700">
          <ShoppingCart className="h-12 w-12 text-slate-300" />
          <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">Your cart is empty</p>
          <Link href="/products" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-8">
            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Items</h2>
              <div className="mt-4 space-y-4">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                  >
                    <CartThumb image={item.image} name={item.name} size="h-16 w-16" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-neutral-100">{item.name}</p>
                      <p className="text-sm text-slate-400">
                        {formatCurrency(unitPrice(item))} x {item.quantity}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {formatCurrency(unitPrice(item) * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Shipping Information</h2>
              <form
                onSubmit={(e) => e.preventDefault()}
                className="mt-4 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div>
                  <label htmlFor="shipping-name" className={labelCls}>Full Name</label>
                  <input
                    id="shipping-name"
                    type="text"
                    value={shipping.name}
                    onChange={(e) => setShipping((s) => ({ ...s, name: e.target.value }))}
                    className={inputClass}
                  />
                  <FieldError message={errors.name} />
                </div>
                <div className="border-t border-slate-100 pt-5 dark:border-neutral-800">
                  <h3 className={groupTitle}>Contact Information</h3>
                  <div className="mt-3">
                    <label htmlFor="shipping-phone" className={labelCls}>Phone Number</label>
                    <input
                      id="shipping-phone"
                      type="tel"
                      value={shipping.phone}
                      onChange={(e) => setShipping((s) => ({ ...s, phone: e.target.value }))}
                      className={inputClass}
                    />
                    <FieldError message={errors.phone} />
                    <label className={checkboxRow}>
                      <input type="checkbox" className={checkbox} checked={savePhone} onChange={(e) => setSavePhone(e.target.checked)} />
                      Save this phone number to my profile
                    </label>
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-5 dark:border-neutral-800">
                  <h3 className={groupTitle}>Shipping Address</h3>
                  <div className="mt-3">
                    <label htmlFor="shipping-address" className={labelCls}>Address</label>
                    <textarea
                      id="shipping-address"
                      rows={2}
                      value={shipping.address}
                      onChange={(e) => setShipping((s) => ({ ...s, address: e.target.value }))}
                      className={inputClass}
                    />
                    <FieldError message={errors.address} />
                    <label className={checkboxRow}>
                      <input type="checkbox" className={checkbox} checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                      Save this address to my profile
                    </label>
                  </div>
                </div>
              </form>
            </section>
          </div>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Summary</h2>
            <SummaryRows {...getTotals(items)} format={formatCurrency} />
            <button
              type="button"
              onClick={placeOrder}
              disabled={submitting}
              className="mt-6 w-full rounded-xl bg-gold-600 py-3 text-sm font-semibold text-white hover:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Placing order..." : "Place Order"}
            </button>
            <Link
              href="/cart"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold-600 hover:text-gold-500 dark:text-gold-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Cart
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
