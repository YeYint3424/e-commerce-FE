"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ordersApi, paymentsApi } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { Order, Payment, PaymentOption } from "@/lib/types";
import { PageSpinner, useRequireAuth } from "@/components/ui";
import { useToast } from "@/components/feedback";

type State =
  | { status: "loading" }
  | { status: "message"; message: string }
  | { status: "ready"; order: Order; options: PaymentOption[] };

const card = "rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900";
const actionBtn =
  "w-full rounded-xl bg-gold-600 py-3 text-sm font-semibold text-white hover:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-60";

async function loadPaymentState(orderId: string, onOptionsError: () => void): Promise<State> {
  let order: Order;
  try {
    order = (await ordersApi.get(orderId)).data.order;
  } catch {
    return { status: "message", message: "We could not find that order." };
  }
  if (order.status !== "PENDING") {
    return { status: "message", message: `This order is ${order.status} and can no longer be paid for.` };
  }
  if (order.paymentId) {
    return { status: "message", message: "A payment has already been submitted for this order." };
  }
  let options: PaymentOption[] = [];
  try {
    options = (await paymentsApi.listOptions({ status: "ACTIVE", limit: 100 })).data.paymentOptions ?? [];
  } catch {
    onOptionsError();
  }
  if (!options.length) {
    return { status: "message", message: "No payment methods are currently available. Please contact support." };
  }
  return { status: "ready", order, options };
}

export function PaymentFlow() {
  const auth = useRequireAuth();
  const orderId = useSearchParams().get("orderId");
  const router = useRouter();
  const toast = useToast();

  const [state, setState] = useState<State>({ status: "loading" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const authed = auth.status === "authenticated";

  useEffect(() => {
    if (!authed) return;
    let cancelled = false;
    const load = orderId
      ? loadPaymentState(orderId, () => toast.error("Could not load payment options"))
      : Promise.resolve<State>({ status: "message", message: "No order was specified." });
    load.then((next) => {
      if (!cancelled) setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, [authed, orderId, toast]);

  // Revoke preview object URLs when replaced or on unmount.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  if (!authed || state.status === "loading") return <PageSpinner />;

  if (state.status === "message") {
    return (
      <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center text-slate-600 dark:border-neutral-700 dark:text-neutral-300">
        {state.message}
      </div>
    );
  }

  const { order, options } = state;
  const selected = options.find((o) => o._id === selectedId);
  const successUrl = `/order-success?orderId=${encodeURIComponent(order._id)}`;

  async function confirmPayment() {
    if (!selectedId) return;
    setBusy(true);
    try {
      const res = await paymentsApi.create({ orderId: order._id, paymentOptionId: selectedId });
      if (res.data.requiresProof) {
        setPayment(res.data.payment);
        setBusy(false);
      } else {
        router.push(successUrl);
      }
    } catch (err) {
      toast.error((err as Error).message || "Failed to create payment");
      setBusy(false);
    }
  }

  async function submitProof() {
    if (!payment) return;
    if (!file) {
      toast.error("Please choose a screenshot to upload");
      return;
    }
    setBusy(true);
    try {
      await paymentsApi.uploadProof(payment._id, file);
      router.push(successUrl);
    } catch (err) {
      toast.error((err as Error).message || "Failed to upload payment proof");
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      <section className={card}>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Order Summary</h2>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-slate-500 dark:text-neutral-400">
            <span>Order</span>
            <span>#{order._id}</span>
          </div>
          <div className="flex justify-between text-slate-500 dark:text-neutral-400">
            <span>Items</span>
            <span>{order.items.length}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white">
            <span>Total</span>
            <span>{formatCurrency(order.total)}</span>
          </div>
        </div>
      </section>

      {!payment ? (
        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Choose a Payment Method</h2>
          <div className="mt-4 space-y-3" role="radiogroup" aria-label="Payment method">
            {options.map((o) => {
              const active = o._id === selectedId;
              return (
                <button
                  key={o._id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSelectedId(o._id)}
                  className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                    active
                      ? "border-gold-500 bg-gold-50 dark:border-gold-500 dark:bg-gold-950/40"
                      : "border-slate-200 bg-white hover:border-gold-300 dark:border-neutral-800 dark:bg-neutral-900"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">{o.name}</p>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500 dark:bg-neutral-800 dark:text-neutral-400">
                      {o.type}
                    </span>
                  </div>
                  {o.description && <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">{o.description}</p>}
                </button>
              );
            })}
          </div>

          {selected && (selected.type === "QR" || selected.type === "BANK") && (
            <div className="mt-4 rounded-2xl border border-gold-200 bg-gold-50 p-4 dark:border-gold-900 dark:bg-gold-950/40">
              <p className="text-sm font-semibold text-slate-800 dark:text-neutral-100">Account Info</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-neutral-300">{selected.accountInfo}</p>
              {selected.qrImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={selected.qrImage}
                  alt="QR code"
                  className="mt-3 h-48 w-48 rounded-xl border border-slate-200 object-cover dark:border-neutral-800"
                />
              )}
            </div>
          )}

          <button type="button" disabled={!selectedId || busy} onClick={confirmPayment} className={`mt-6 ${actionBtn}`}>
            {busy ? "Processing..." : "Confirm Payment Method"}
          </button>
        </section>
      ) : (
        <section className={card}>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Upload Payment Proof</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
            Please upload a screenshot of your payment confirmation.
          </p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Payment proof screenshot"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              setPreview(f ? URL.createObjectURL(f) : null);
            }}
            className="mt-4 block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-gold-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-gold-700 dark:text-neutral-300 dark:file:bg-gold-950 dark:file:text-gold-300"
          />
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="Payment proof preview"
              className="mt-4 h-48 w-48 rounded-xl border border-slate-200 object-cover dark:border-neutral-800"
            />
          )}
          <button type="button" disabled={busy} onClick={submitProof} className={`mt-4 ${actionBtn}`}>
            {busy ? "Uploading..." : "Upload Proof"}
          </button>
        </section>
      )}
    </div>
  );
}
