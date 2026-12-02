"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle } from "lucide-react";
import { ordersApi } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import type { Order } from "@/lib/types";
import { PageSpinner, useRequireAuth } from "@/components/ui";
import { useToast } from "@/components/feedback";

type State = { status: "loading" } | { status: "error" } | { status: "ok"; order: Order };

export function OrderSuccess() {
  const auth = useRequireAuth();
  const orderId = useSearchParams().get("orderId");
  const toast = useToast();
  const [state, setState] = useState<State>({ status: "loading" });
  const authed = auth.status === "authenticated";

  useEffect(() => {
    if (!authed) return;
    if (!orderId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState({ status: "error" });
      return;
    }
    ordersApi
      .get(orderId)
      .then((res) => setState({ status: "ok", order: res.data.order }))
      .catch(() => {
        toast.error("Could not load order details");
        setState({ status: "error" });
      });
  }, [authed, orderId, toast]);

  if (!authed || state.status === "loading") return <PageSpinner />;

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-neutral-700">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">We could not load this order.</p>
        <Link href="/products" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const { order } = state;
  const payment = order.paymentId;
  const awaitingVerification =
    payment && typeof payment === "object" && ["QR", "BANK"].includes(payment.methodType) && payment.status === "PENDING";

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 py-16 text-center dark:border-emerald-800 dark:bg-emerald-950/40">
      <CheckCircle className="h-12 w-12 text-emerald-500" />
      <p className="text-lg font-semibold text-emerald-800 dark:text-emerald-200">Order confirmed</p>
      <p className="text-sm text-emerald-700 dark:text-emerald-300">
        Order <span className="font-semibold">#{order._id}</span> - Status: <span className="font-semibold">{order.status}</span>
      </p>
      <div className="text-sm text-emerald-700 dark:text-emerald-300">
        {order.items.length} item(s) - Total: <span className="font-semibold">{formatCurrency(order.total)}</span>
      </div>
      <p className="max-w-md text-sm text-emerald-600 dark:text-emerald-300">
        {awaitingVerification ? "Your order is awaiting payment verification." : "Your order is pending confirmation."}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href={`/voucher/${order._id}`}
          className="rounded-full border border-emerald-300 px-5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
        >
          View Voucher
        </Link>
        <Link href="/products" className="rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
