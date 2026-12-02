"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { vouchersApi } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Pagination as PaginationInfo, Voucher } from "@/lib/types";
import { PageSpinner, Pagination, StatusBadge, useRequireAuth } from "@/components/ui";
import { useCancelOrder } from "@/components/use-cancel-order";

const GRID_COLS = "sm:grid-cols-[1fr_1.6fr_0.9fr_0.9fr_0.9fr_1.2fr]";
const mobileLabel = "text-[11px] font-semibold tracking-wide text-slate-400 uppercase sm:hidden";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "COMPLETED", "CANCELLED", "PAYMENT_FAILED"];

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; vouchers: Voucher[]; pagination?: PaginationInfo };

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <div className={`grid grid-cols-1 gap-3 ${GRID_COLS} sm:items-center sm:gap-4`}>
            <div className="h-4 w-24 rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-4 w-40 rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-4 w-16 rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-neutral-800" />
            <div className="h-4 w-20 rounded bg-slate-200 dark:bg-neutral-800" />
            <div className="h-8 w-24 rounded-full bg-slate-200 dark:bg-neutral-800" />
          </div>
        </div>
      ))}
    </>
  );
}

export default function VoucherListPage() {
  const auth = useRequireAuth();
  const cancelOrder = useCancelOrder();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState<State>({ status: "loading" });
  const authed = auth.status === "authenticated";

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const res = await vouchersApi.list({ status: statusFilter, page, limit: 10 });
      setState({ status: "ok", vouchers: res.data.vouchers ?? [], pagination: res.pagination });
    } catch (err) {
      setState({ status: "error", message: (err as Error).message });
    }
  }, [statusFilter, page]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch
    if (authed) load();
  }, [authed, load]);

  if (!authed) return <PageSpinner />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Orders</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
            View your order history and download vouchers for confirmed orders.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="filter-status" className="text-sm text-slate-500 dark:text-neutral-400">
            Status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="">All</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className={`mt-8 hidden rounded-xl bg-slate-100 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase sm:grid ${GRID_COLS} sm:gap-4 dark:bg-neutral-900 dark:text-neutral-400`}
      >
        <span>Voucher</span>
        <span>Items</span>
        <span>Total</span>
        <span>Status</span>
        <span>Date</span>
        <span>Actions</span>
      </div>

      <div className="mt-4 space-y-3">
        {state.status === "loading" && <SkeletonRows />}
        {state.status === "error" && <p className="py-10 text-center text-sm text-rose-400">{state.message}</p>}
        {state.status === "ok" && state.vouchers.length === 0 && (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 py-20 text-center dark:border-neutral-700">
            <Receipt className="h-12 w-12 text-slate-300" />
            <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">You haven&apos;t placed any orders yet</p>
            <Link href="/products" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
              Browse Products
            </Link>
          </div>
        )}
        {state.status === "ok" &&
          state.vouchers.map((v) => {
            const items = v.items ?? [];
            const first = items.length ? items[0].productName : "-";
            const summary = items.length > 1 ? `${first} and ${items.length - 1} more` : first;
            return (
              <div
                key={v.orderId}
                className={`grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 ${GRID_COLS} sm:items-center sm:gap-4 dark:border-neutral-800 dark:bg-neutral-900`}
              >
                <div>
                  <p className={mobileLabel}>Voucher</p>
                  <p className="font-mono text-sm font-semibold text-slate-800 dark:text-neutral-100">{v.voucherId}</p>
                </div>
                <div className="min-w-0">
                  <p className={mobileLabel}>Items</p>
                  <p className="truncate text-sm text-slate-600 dark:text-neutral-300">{summary}</p>
                </div>
                <div>
                  <p className={mobileLabel}>Total</p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(v.total)}</p>
                </div>
                <div>
                  <p className={mobileLabel}>Status</p>
                  <StatusBadge status={v.orderStatus} />
                </div>
                <div>
                  <p className={mobileLabel}>Date</p>
                  <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(v.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
                  <Link
                    href={`/voucher/${v.orderId}`}
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-gold-300 hover:text-gold-600 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-gold-700 dark:hover:text-gold-400"
                  >
                    View
                  </Link>
                  {v.orderStatus === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => cancelOrder(v.orderId, load)}
                      className="rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {state.status === "ok" && (
        <Pagination
          pagination={state.pagination}
          onChange={(p) => {
            setPage(p);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}
    </div>
  );
}
