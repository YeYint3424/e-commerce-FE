"use client";

import { useEffect, useState } from "react";
import { BarChart2, DollarSign, ShoppingCart, TrendingUp } from "lucide-react";
import { adminOrdersApi } from "@/lib/admin/api";
import type { AdminOrder } from "@/lib/admin/types";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  Cell,
  DataTable,
  PageHeader,
  PaymentBadge,
  errorMessage,
  filterSelectClass,
  rowClass,
  usePagedList,
} from "@/components/admin/ui";
import { useToast } from "@/components/feedback";
import { StatusBadge } from "@/components/ui";

const GRID = "sm:grid-cols-[0.9fr_1.3fr_1fr_1fr_1fr_1fr]";
const FULFILLED_STATUSES = "CONFIRMED,PROCESSING,SHIPPED,DELIVERED,COMPLETED";
// The API caps `limit` at 100, so the summary pages through every result.
const SUMMARY_PAGE_SIZE = 100;

type Filters = { status: string; startDate: string; endDate: string };
const EMPTY: Filters = { status: "", startDate: "", endDate: "" };

async function loadSummary(query: Record<string, string>) {
  const first = await adminOrdersApi.list({ ...query, page: 1, limit: SUMMARY_PAGE_SIZE });
  const totalPages = first.pagination?.totalPages ?? 1;
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      adminOrdersApi.list({ ...query, page: i + 2, limit: SUMMARY_PAGE_SIZE }),
    ),
  );
  const orders = [first, ...rest].flatMap((r) => r.data.orders);
  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const orderCount = first.pagination?.totalItems ?? orders.length;
  return { totalRevenue, orderCount, averageOrderValue: orders.length ? totalRevenue / orders.length : 0 };
}

const dateInputClass =
  "rounded-full border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200";

export function SalesHistory() {
  const toast = useToast();
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof loadSummary>> | null>(null);

  const query = {
    status: filters.status || FULFILLED_STATUSES,
    startDate: filters.startDate,
    endDate: filters.endDate,
  };
  const queryKey = JSON.stringify(query);
  const list = usePagedList<AdminOrder>(adminOrdersApi.list, "orders", { ...query, page, limit: 10 });

  useEffect(() => {
    let current = true;
    loadSummary(JSON.parse(queryKey))
      .then((s) => current && setSummary(s))
      .catch((err) => current && toast.error(errorMessage(err, "Failed to load sales summary")));
    return () => {
      current = false;
    };
  }, [queryKey, toast]);

  function update(patch: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...patch }));
    setPage(1);
  }

  const cards = summary
    ? [
        { label: "Total Revenue", value: formatCurrency(summary.totalRevenue), icon: DollarSign },
        { label: "Fulfilled Orders", value: summary.orderCount, icon: ShoppingCart },
        { label: "Average Order Value", value: formatCurrency(summary.averageOrderValue), icon: TrendingUp },
      ]
    : null;

  return (
    <>
      <PageHeader title="Sales History" description="Browse completed and fulfilled orders by date range." />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {cards
          ? cards.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="anim-fade-in rounded-2xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-50 text-gold-600 dark:bg-gold-950/60 dark:text-gold-300">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              </div>
            ))
          : Array.from({ length: 3 }, (_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
              />
            ))}
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          From
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => update({ startDate: e.target.value })}
            className={dateInputClass}
          />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          To
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => update({ endDate: e.target.value })}
            className={dateInputClass}
          />
        </label>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => update({ status: e.target.value })}
          className={filterSelectClass}
        >
          <option value="">All Fulfilled Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PROCESSING">Processing</option>
          <option value="SHIPPED">Shipped</option>
          <option value="DELIVERED">Delivered</option>
          <option value="COMPLETED">Completed</option>
        </select>
        <button
          type="button"
          onClick={() => update(EMPTY)}
          className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Clear
        </button>
      </div>

      <DataTable
        list={list}
        columns={["Order", "Customer", "Total", "Payment", "Status", "Date"]}
        gridCols={GRID}
        emptyIcon={BarChart2}
        emptyTitle="No sales in this range"
        emptyDescription="Try widening the date range or clearing filters."
        onPageChange={setPage}
        renderRow={(o) => (
          <div key={o._id} className={rowClass(GRID)}>
            <Cell label="Order">
              <p className="font-mono text-xs text-slate-500 dark:text-neutral-400">#{o._id.slice(-8)}</p>
            </Cell>
            <Cell label="Customer">
              <p className="truncate font-medium text-slate-900 dark:text-white">{o.customer?.name ?? "Unknown"}</p>
            </Cell>
            <Cell label="Total">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{formatCurrency(o.total)}</p>
            </Cell>
            <Cell label="Payment">
              {o.paymentId ? <PaymentBadge status={o.paymentId.status} /> : <span className="text-xs text-slate-400">N/A</span>}
            </Cell>
            <Cell label="Status">
              <StatusBadge status={o.status} />
            </Cell>
            <Cell label="Date">
              <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(o.createdAt)}</p>
            </Cell>
          </div>
        )}
      />
    </>
  );
}
