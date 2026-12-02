"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAuth, type AuthState } from "@/lib/auth";
import type { OrderStatus, Pagination as PaginationInfo } from "@/lib/types";

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:ring-gold-900";

export const primaryButtonClass =
  "rounded-xl bg-gold-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-60";

export function FieldError({ message }: { message?: string }) {
  return <p className="mt-1 min-h-4 text-xs text-rose-500">{message}</p>;
}

/**
 * Sends anonymous visitors to /login?next=<current page>. Returns the auth state;
 * pages should render a loading state until it is `authenticated`.
 */
export function useRequireAuth(): AuthState {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (auth.status === "anonymous") {
      const next = `${pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [auth.status, pathname, router]);

  return auth;
}

export function PageSpinner() {
  return (
    <div className="flex justify-center py-24">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold-200 border-t-gold-600" />
    </div>
  );
}

const STATUS_BADGE_CLASSES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  CONFIRMED: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  PROCESSING: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  SHIPPED: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  DELIVERED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  COMPLETED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  CANCELLED: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  PAYMENT_FAILED: "bg-slate-200 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300",
};

export function StatusBadge({ status }: { status: OrderStatus | string }) {
  const cls = STATUS_BADGE_CLASSES[status] ?? "bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300";
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{status}</span>;
}

export function Pagination({
  pagination,
  onChange,
}: {
  pagination?: PaginationInfo | null;
  onChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages } = pagination;

  const pages: (number | "...")[] = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "...") pages.push("...");
  }

  return (
    <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1.5">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="rounded-full border border-slate-200 p-2 text-slate-500 disabled:opacity-40 dark:border-neutral-700"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, idx) =>
        p === "..." ? (
          <span key={`gap-${idx}`} className="px-2 text-slate-400">
            ...
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onChange(p)}
            className={`h-9 w-9 rounded-full text-sm font-medium transition-colors ${
              p === page
                ? "bg-gold-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="rounded-full border border-slate-200 p-2 text-slate-500 disabled:opacity-40 dark:border-neutral-700"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
