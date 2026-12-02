"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { adminOrdersApi } from "@/lib/admin/api";
import type { AdminOrder } from "@/lib/admin/types";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  Cell,
  DataTable,
  PageHeader,
  PaymentBadge,
  SearchInput,
  filterSelectClass,
  rowButtonClass,
  rowClass,
  usePagedList,
} from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui";
import { OrderDetail } from "./order-detail";

const GRID = "sm:grid-cols-[0.9fr_1.2fr_1.4fr_0.9fr_1fr_1fr_1fr_0.9fr]";
const STATUSES = [
  ["PENDING", "Pending"],
  ["CONFIRMED", "Confirmed"],
  ["PROCESSING", "Processing"],
  ["SHIPPED", "Shipped"],
  ["DELIVERED", "Delivered"],
  ["COMPLETED", "Completed"],
  ["CANCELLED", "Cancelled"],
  ["PAYMENT_FAILED", "Payment Failed"],
] as const;

export function OrdersManager() {
  const router = useRouter();
  const pathname = usePathname();
  // ?orderId=... (from a notification) opens that order's details.
  const linkedOrderId = useSearchParams().get("orderId");
  const [filters, setFilters] = useState({ search: "", status: "", page: 1 });
  const [openId, setOpenId] = useState<string | null>(linkedOrderId);
  const list = usePagedList<AdminOrder>(adminOrdersApi.list, "orders", { ...filters, limit: 10 });

  useEffect(() => {
    // Syncing from the URL (an external source); a new notification click changes it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (linkedOrderId) setOpenId(linkedOrderId);
  }, [linkedOrderId]);

  function closeDetail() {
    setOpenId(null);
    if (linkedOrderId) router.replace(pathname, { scroll: false });
  }

  return (
    <>
      <PageHeader title="Orders" description="Review, confirm, and manage customer orders." />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Search by customer, email or order ID..."
          onSearch={(search) => setFilters((f) => ({ ...f, search, page: 1 }))}
        />
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className={filterSelectClass}
        >
          <option value="">All Statuses</option>
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        list={list}
        columns={["Order", "Customer", "Items", "Total", "Payment", "Status", "Date", "Actions"]}
        gridCols={GRID}
        emptyIcon={ShoppingCart}
        emptyTitle="No orders found"
        emptyDescription="Try adjusting your search or filters."
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        renderRow={(o) => (
          <div key={o._id} className={rowClass(GRID)}>
            <Cell label="Order">
              <p className="font-mono text-xs text-slate-500 dark:text-neutral-400">#{o._id.slice(-8)}</p>
            </Cell>
            <Cell label="Customer">
              <p className="truncate font-medium text-slate-900 dark:text-white">{o.customer?.name ?? "Unknown"}</p>
            </Cell>
            <Cell label="Items">
              <p className="truncate text-sm text-slate-600 dark:text-neutral-300">
                {o.items.length
                  ? `${o.items[0].productName}${o.items.length > 1 ? ` +${o.items.length - 1} more` : ""}`
                  : "-"}
              </p>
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
            <div className="pt-1 sm:pt-0">
              <button type="button" onClick={() => setOpenId(o._id)} className={rowButtonClass}>
                View
              </button>
            </div>
          </div>
        )}
      />

      {openId && <OrderDetail key={openId} orderId={openId} onClose={closeDetail} onChanged={list.reload} />}
    </>
  );
}
