"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { adminOrdersApi, adminPaymentsApi, adminProductsApi } from "@/lib/admin/api";
import type { AdminOrder, AdminProduct } from "@/lib/admin/types";
import type { OrderStatus } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Field, Modal, PaymentBadge, errorMessage, fieldClass, rowButtonClass, submitButtonClass } from "@/components/admin/ui";
import { useConfirm, usePrompt, useToast } from "@/components/feedback";
import { PageSpinner, StatusBadge } from "@/components/ui";

const STATUS_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PENDING: ["CONFIRMED", "CANCELLED", "PAYMENT_FAILED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["COMPLETED"],
};
const REASON_REQUIRED: OrderStatus[] = ["CANCELLED", "PAYMENT_FAILED"];
const STATUS_LABELS: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Confirm Order",
  CANCELLED: "Cancel Order",
  PAYMENT_FAILED: "Mark Payment Failed",
  PROCESSING: "Mark Processing",
  SHIPPED: "Mark Shipped",
  DELIVERED: "Mark Delivered",
  COMPLETED: "Mark Completed",
};
const EDITABLE: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING"];

function useLatest<T>(value: T) {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
}

const sectionLabel = "mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase";

export function OrderDetail({
  orderId,
  onClose,
  onChanged,
}: {
  orderId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const prompt = usePrompt();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [view, setView] = useState<"detail" | "edit" | "proof">("detail");

  const refresh = useCallback(async () => {
    try {
      setOrder((await adminOrdersApi.get(orderId)).data.order);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load order"));
      return false;
    }
    return true;
  }, [orderId, toast]);

  // Parents pass inline callbacks; a ref keeps them out of effect deps so
  // re-renders don't refetch.
  const onCloseRef = useLatest(onClose);
  useEffect(() => {
    // setState happens after the request resolves, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().then((ok) => !ok && onCloseRef.current());
  }, [refresh, onCloseRef]);

  /** Runs a mutation, then refreshes this order and the list behind it. */
  async function run(action: () => Promise<unknown>, success: string, failure: string) {
    try {
      await action();
      toast.success(success);
      onChanged();
      await refresh();
      return true;
    } catch (err) {
      toast.error(errorMessage(err, failure));
      return false;
    }
  }

  async function changeStatus(status: OrderStatus) {
    const label = STATUS_LABELS[status] ?? status;
    let reason: string | undefined;
    if (REASON_REQUIRED.includes(status)) {
      const entered = await prompt({
        title: `${label}?`,
        message: "This action requires a reason and cannot be undone from here.",
        label: "Reason for this change",
        confirmLabel: "Continue",
        required: true,
        multiline: true,
      });
      if (!entered) return;
      reason = entered;
    } else if (!(await confirm({ title: `${label}?`, confirmLabel: "Confirm" }))) {
      return;
    }
    await run(() => adminOrdersApi.changeStatus(orderId, status, reason), "Order status updated", "Failed to update order status");
  }

  async function verifyPayment(paymentId: string) {
    if (!(await confirm({ title: "Verify this payment?", confirmLabel: "Verify" }))) return;
    await run(() => adminPaymentsApi.verify(paymentId), "Payment verified", "Failed to verify payment");
  }

  async function rejectPayment(paymentId: string) {
    const reason = await prompt({
      title: "Reject this payment?",
      label: "Reason for rejecting this payment",
      confirmLabel: "Reject Payment",
      required: true,
      multiline: true,
    });
    if (!reason) return;
    await run(() => adminPaymentsApi.reject(paymentId, reason), "Payment rejected", "Failed to reject payment");
  }

  if (!order) {
    return (
      <Modal title="Order" onClose={onClose}>
        <PageSpinner />
      </Modal>
    );
  }

  const payment = order.paymentId;

  if (view === "proof" && payment?.proofImage) {
    return (
      <Modal title="Payment Proof" onClose={() => setView("detail")}>
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded proof served from the API */}
        <img src={payment.proofImage} alt="Payment proof" className="w-full rounded-xl" />
      </Modal>
    );
  }

  if (view === "edit") {
    return (
      <EditItems
        order={order}
        onClose={() => setView("detail")}
        onSubmit={async (payload) => {
          const ok = await run(() => adminOrdersApi.edit(orderId, payload), "Order updated", "Failed to update order");
          if (ok) setView("detail");
        }}
      />
    );
  }

  const nextStatuses = STATUS_TRANSITIONS[order.status] ?? [];
  const canVerify = payment && (!["QR", "BANK"].includes(payment.methodType) || !!payment.proofImage);

  return (
    <Modal title={`Order #${order._id.slice(-8)}`} onClose={onClose} wide>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={order.status} />
          <span className="text-xs text-slate-400">Placed {formatDate(order.createdAt)}</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className={sectionLabel}>Customer</p>
            <p className="text-sm text-slate-700 dark:text-neutral-200">{order.customer?.name ?? "-"}</p>
            <p className="text-sm text-slate-500 dark:text-neutral-400">{order.customer?.email}</p>
          </div>
          <div>
            <p className={sectionLabel}>Shipping</p>
            <p className="text-sm text-slate-700 dark:text-neutral-200">
              {order.shippingInfo.name} - {order.shippingInfo.phone}
            </p>
            <p className="text-sm text-slate-500 dark:text-neutral-400">{order.shippingInfo.address}</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-neutral-800">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:bg-neutral-800 dark:text-neutral-400">
              <tr>
                <th className="px-3 py-2">Product</th>
                <th className="px-3 py-2">Qty</th>
                <th className="px-3 py-2">Unit Price</th>
                <th className="px-3 py-2">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-neutral-800">
              {order.items.map((item, i) => (
                <tr key={`${item.product}-${i}`}>
                  <td className="px-3 py-2 text-slate-700 dark:text-neutral-200">{item.productName}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-neutral-300">{item.quantity}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-neutral-300">{formatCurrency(item.unitPrice)}</td>
                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-white">{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-6 border-t border-slate-100 pt-3 text-sm dark:border-neutral-800">
          <span className="text-slate-500 dark:text-neutral-400">Subtotal: {formatCurrency(order.subtotal)}</span>
          <span className="font-semibold text-slate-900 dark:text-white">Total: {formatCurrency(order.total)}</span>
        </div>

        {!!order.editHistory?.length && (
          <div>
            <p className={sectionLabel}>Change Notes</p>
            <ul className="space-y-2">
              {order.editHistory.map((entry, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-neutral-800 dark:text-neutral-300"
                >
                  <span className="font-medium">{formatDate(entry.createdAt)}:</span> {entry.reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {order.cancelReason && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
            Cancelled: {order.cancelReason}
          </p>
        )}

        <div>
          <p className={sectionLabel}>Payment</p>
          {!payment ? (
            <p className="text-sm text-slate-400">No payment has been created for this order yet.</p>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900 dark:text-white">{payment.methodName}</span>
                <PaymentBadge status={payment.status} />
                <span className="text-slate-500 dark:text-neutral-400">{formatCurrency(payment.amount)}</span>
              </div>
              {payment.rejectionReason && (
                <p className="text-xs text-rose-500">Rejection reason: {payment.rejectionReason}</p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {payment.proofImage && (
                  <button type="button" onClick={() => setView("proof")} className={rowButtonClass}>
                    View Payment Proof
                  </button>
                )}
                {payment.status === "PENDING" && (
                  <>
                    <button
                      type="button"
                      disabled={!canVerify}
                      title={canVerify ? undefined : "Waiting for payment proof"}
                      onClick={() => verifyPayment(payment._id)}
                      className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Verify Payment
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectPayment(payment._id)}
                      className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                    >
                      Reject Payment
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div>
          <p className={sectionLabel}>Update Status</p>
          {nextStatuses.length === 0 ? (
            <p className="text-sm text-slate-400">No further status transitions available.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {nextStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => changeStatus(status)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    REASON_REQUIRED.includes(status)
                      ? "border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                      : "bg-gold-600 text-white hover:bg-gold-500"
                  }`}
                >
                  {STATUS_LABELS[status] ?? status}
                </button>
              ))}
            </div>
          )}
        </div>

        {EDITABLE.includes(order.status) && (
          <button
            type="button"
            onClick={() => setView("edit")}
            className="w-full rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-gold-300 hover:text-gold-600 dark:border-neutral-700 dark:text-neutral-300"
          >
            Edit Items
          </button>
        )}
      </div>
    </Modal>
  );
}

interface EditableItem {
  productId: string;
  productName: string;
  quantity: number;
}

function EditItems({
  order,
  onClose,
  onSubmit,
}: {
  order: AdminOrder;
  onClose: () => void;
  onSubmit: (payload: { items: { productId: string; quantity: number }[]; reason: string }) => Promise<void>;
}) {
  const toast = useToast();
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [items, setItems] = useState<EditableItem[]>(() =>
    order.items.map((i) => ({ productId: String(i.product), productName: i.productName, quantity: i.quantity })),
  );
  const [toAdd, setToAdd] = useState("");
  const [saving, setSaving] = useState(false);

  const onCloseRef = useLatest(onClose);
  useEffect(() => {
    adminProductsApi
      .list({ status: "ACTIVE", limit: 100 })
      .then((res) => setProducts(res.data.products))
      .catch(() => {
        toast.error("Failed to load products for editing");
        onCloseRef.current();
      });
  }, [toast, onCloseRef]);

  function addItem() {
    const product = products?.find((p) => p._id === toAdd);
    if (!product) return;
    if (items.some((i) => i.productId === product._id)) {
      toast.warning("That product is already in the order");
      return;
    }
    setItems((all) => [...all, { productId: product._id, productName: product.name, quantity: 1 }]);
    setToAdd("");
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!items.length) {
      toast.error("An order must have at least one item");
      return;
    }
    const reason = String(new FormData(e.currentTarget).get("reason") ?? "").trim();
    setSaving(true);
    await onSubmit({ items: items.map(({ productId, quantity }) => ({ productId, quantity })), reason });
    setSaving(false);
  }

  return (
    <Modal title="Edit Order Items" onClose={onClose}>
      {!products ? (
        <PageSpinner />
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            {items.map((item) => (
              <div key={item.productId} className="flex items-center gap-2">
                <span className="flex-1 truncate text-sm text-slate-700 dark:text-neutral-200">{item.productName}</span>
                <input
                  type="number"
                  min={1}
                  required
                  aria-label={`Quantity of ${item.productName}`}
                  value={item.quantity}
                  onChange={(e) =>
                    setItems((all) =>
                      all.map((i) => (i.productId === item.productId ? { ...i, quantity: Number(e.target.value) } : i)),
                    )
                  }
                  className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
                />
                <button
                  type="button"
                  aria-label={`Remove ${item.productName}`}
                  onClick={() => setItems((all) => all.filter((i) => i.productId !== item.productId))}
                  className="rounded-full p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Product to add"
              value={toAdd}
              onChange={(e) => setToAdd(e.target.value)}
              className={fieldClass}
            >
              <option value="">Add a product...</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addItem}
              className="shrink-0 rounded-xl bg-slate-100 px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-neutral-800 dark:text-neutral-200"
            >
              Add
            </button>
          </div>
          <Field label="Reason for change (required)">
            <textarea required name="reason" rows={2} className={fieldClass} />
          </Field>
          <button type="submit" disabled={saving} className={submitButtonClass}>
            Save Changes
          </button>
        </form>
      )}
    </Modal>
  );
}
