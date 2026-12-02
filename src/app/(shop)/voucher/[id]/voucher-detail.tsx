"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, Download, Loader2, ShoppingBag, XCircle } from "lucide-react";
import { vouchersApi } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Voucher } from "@/lib/types";
import { StatusBadge, useRequireAuth } from "@/components/ui";
import { useToast } from "@/components/feedback";
import { PDF_ELIGIBLE_STATUSES, useCancelOrder } from "@/components/use-cancel-order";

type State = { status: "loading" } | { status: "error" } | { status: "ok"; voucher: Voucher };

const card = "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900";
const cardTitle = "text-sm font-bold tracking-wide text-slate-400 uppercase";

function Skeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="h-6 w-40 rounded bg-slate-200 dark:bg-neutral-800" />
      <div className="h-4 w-full rounded bg-slate-200 dark:bg-neutral-800" />
      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-neutral-800" />
      <div className="h-24 w-full rounded bg-slate-200 dark:bg-neutral-800" />
    </div>
  );
}

export function VoucherDetail() {
  const { id } = useParams<{ id: string }>();
  const auth = useRequireAuth();
  const toast = useToast();
  const cancelOrder = useCancelOrder();
  const [state, setState] = useState<State>({ status: "loading" });
  const [downloading, setDownloading] = useState(false);
  const authed = auth.status === "authenticated";

  const load = useCallback(async () => {
    try {
      const res = await vouchersApi.get(id);
      setState({ status: "ok", voucher: res.data.voucher });
    } catch {
      setState({ status: "error" });
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch
    if (authed) load();
  }, [authed, load]);

  if (!authed || state.status === "loading") return <Skeleton />;

  if (state.status === "error") {
    return (
      <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-neutral-700">
        <AlertCircle className="h-12 w-12 text-slate-300" />
        <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">We could not load this voucher.</p>
        <Link href="/voucher-list" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const { voucher } = state;
  const customer = voucher.customer ?? {};

  async function download() {
    setDownloading(true);
    try {
      await vouchersApi.downloadPdf(voucher.orderId);
    } catch (err) {
      toast.error((err as Error).message || "Failed to download voucher");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-gold-500 to-gold-700 text-white">
              <ShoppingBag className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">Shoply</p>
              <p className="text-xs text-slate-400">Order Voucher</p>
            </div>
          </div>
          <StatusBadge status={voucher.orderStatus} />
        </div>
        <div className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
          <p className="text-slate-500 dark:text-neutral-400">
            Voucher ID: <span className="font-mono font-semibold text-slate-800 dark:text-neutral-100">{voucher.voucherId}</span>
          </p>
          <p className="text-slate-500 dark:text-neutral-400">
            Order ID: <span className="font-mono font-semibold text-slate-800 dark:text-neutral-100">{voucher.orderId}</span>
          </p>
          <p className="text-slate-500 dark:text-neutral-400">
            Order Date: <span className="font-semibold text-slate-800 dark:text-neutral-100">{formatDate(voucher.createdAt)}</span>
          </p>
        </div>
      </div>

      <div className={card}>
        <h2 className={cardTitle}>Customer</h2>
        <div className="mt-3 grid gap-1 text-sm text-slate-700 dark:text-neutral-200">
          <p><span className="text-slate-400">Name:</span> {customer.name || "-"}</p>
          <p><span className="text-slate-400">Email:</span> {customer.email || "-"}</p>
          <p><span className="text-slate-400">Phone:</span> {customer.phone || "-"}</p>
          <p><span className="text-slate-400">Address:</span> {customer.address || "-"}</p>
        </div>
      </div>

      <div className={card}>
        <h2 className={cardTitle}>Items</h2>
        <div className="mt-3 space-y-3">
          {voucher.items.map((item, i) => (
            <div
              key={`${item.productName}-${i}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 px-4 py-3 dark:border-neutral-800"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800 dark:text-neutral-100">{item.productName}</p>
                <p className="text-xs text-slate-400">
                  {formatCurrency(item.unitPrice)} x {item.quantity}
                </p>
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(item.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 border-t border-slate-200 pt-4 text-sm dark:border-neutral-800">
          <div className="flex justify-between text-slate-500 dark:text-neutral-400">
            <span>Subtotal</span>
            <span>{formatCurrency(voucher.subtotal)}</span>
          </div>
          <div className="mt-1 flex justify-between text-base font-bold text-slate-900 dark:text-white">
            <span>Total</span>
            <span>{formatCurrency(voucher.total)}</span>
          </div>
        </div>
      </div>

      <div className={card}>
        <h2 className={cardTitle}>Payment Method</h2>
        <div className="mt-3 text-sm text-slate-700 dark:text-neutral-200">
          {voucher.paymentMethod ? (
            <>
              <p>
                <span className="text-slate-400">Method:</span> {voucher.paymentMethod.name} ({voucher.paymentMethod.type})
              </p>
              <p className="mt-1">
                <span className="text-slate-400">Status:</span> {voucher.paymentMethod.status}
              </p>
            </>
          ) : (
            <p className="text-slate-400">Not yet selected</p>
          )}
        </div>
      </div>

      {voucher.changeNotes && voucher.changeNotes.length > 0 && (
        <div className={card}>
          <h2 className={cardTitle}>Change Notes</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-neutral-300">
            {voucher.changeNotes.map((note, i) => (
              <li key={i} className="rounded-xl border border-slate-100 px-4 py-3 dark:border-neutral-800">
                <p className="text-slate-700 dark:text-neutral-200">{note.reason || "No reason provided"}</p>
                <p className="mt-0.5 text-xs text-slate-400">{formatDate(note.createdAt)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {PDF_ELIGIBLE_STATUSES.includes(voucher.orderStatus) && (
          <button
            type="button"
            onClick={download}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-gold-500 disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {downloading ? "Preparing..." : "Download Voucher (PDF)"}
          </button>
        )}
        {voucher.orderStatus === "PENDING" && (
          <button
            type="button"
            onClick={() => cancelOrder(voucher.orderId, load)}
            className="inline-flex items-center gap-2 rounded-full border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            <XCircle className="h-4 w-4" />
            Cancel Order
          </button>
        )}
      </div>
    </div>
  );
}
