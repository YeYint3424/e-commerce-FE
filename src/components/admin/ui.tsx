"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Inbox, Search, X, type LucideIcon } from "lucide-react";
import { Pagination } from "@/components/ui";
import type { ApiResponse, Pagination as PaginationInfo } from "@/lib/types";

export const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:ring-gold-900";

export const filterSelectClass =
  "rounded-full border border-slate-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200";

export const submitButtonClass =
  "w-full rounded-xl bg-gold-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-60";

export const rowButtonClass =
  "rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-gold-300 hover:text-gold-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-gold-700 dark:hover:text-gold-400";

export const dangerRowButtonClass =
  "rounded-full border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function AddButton({ label, onClick, icon: Icon }: { label: string; onClick: () => void; icon: LucideIcon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded-full bg-gold-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gold-500"
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-neutral-300">{label}</span>
      {children}
    </label>
  );
}

/** A search box that reports its value 350ms after the user stops typing. */
export function SearchInput({ placeholder, onSearch }: { placeholder: string; onSearch: (value: string) => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 dark:border-neutral-700 dark:bg-neutral-900">
      <Search className="h-4 w-4 text-slate-400" />
      <input
        type="search"
        placeholder={placeholder}
        onChange={(e) => {
          const value = e.target.value.trim();
          clearTimeout(timer.current);
          timer.current = setTimeout(() => onSearch(value), 350);
        }}
        className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
      />
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A confirm/prompt on top of this modal handles its own Escape.
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("[data-feedback-dialog]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[9997] flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`anim-scale-in my-8 w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900`}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-neutral-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const PILL = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold";

const ACTIVE_CLASSES: Record<string, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  INACTIVE: "bg-slate-200 text-slate-600 dark:bg-neutral-800 dark:text-neutral-300",
};

export function ActiveBadge({ status }: { status: string }) {
  return <span className={`${PILL} ${ACTIVE_CLASSES[status] ?? ACTIVE_CLASSES.INACTIVE}`}>{status}</span>;
}

const PAYMENT_CLASSES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  VERIFIED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  REJECTED: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
};

export function PaymentBadge({ status }: { status?: string | null }) {
  if (!status) return <span className="text-sm text-slate-400">-</span>;
  return (
    <span className={`${PILL} ${PAYMENT_CLASSES[status] ?? "bg-slate-100 text-slate-600"}`}>{status}</span>
  );
}

/** A grid cell that shows its column name above the value on mobile. */
export function Cell({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase sm:hidden">{label}</p>
      {children}
    </div>
  );
}

export function rowClass(gridCols: string) {
  return `grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:items-center sm:gap-4 dark:border-neutral-800 dark:bg-neutral-900 ${gridCols}`;
}

type Params = Record<string, string | number | undefined>;

export interface PagedList<T> {
  status: "loading" | "error" | "ready";
  items: T[];
  pagination: PaginationInfo | null;
  error: string;
  reload: () => void;
}

/**
 * Loads one page of a list endpoint whenever `params` change. Responses that
 * arrive after a newer request started are dropped.
 */
export function usePagedList<T>(
  fetchPage: (params: Params) => Promise<ApiResponse<Record<string, T[]>>>,
  key: string,
  params: Params,
): PagedList<T> {
  const [state, setState] = useState<Omit<PagedList<T>, "reload">>({
    status: "loading",
    items: [],
    pagination: null,
    error: "",
  });
  const [version, setVersion] = useState(0);
  const paramsKey = JSON.stringify(params);
  const fetchRef = useRef(fetchPage);
  useEffect(() => {
    fetchRef.current = fetchPage;
  });

  useEffect(() => {
    let current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((s) => ({ ...s, status: "loading", error: "" }));
    fetchRef
      .current(JSON.parse(paramsKey) as Params)
      .then((res) => {
        if (current) setState({ status: "ready", items: res.data[key] ?? [], pagination: res.pagination ?? null, error: "" });
      })
      .catch((err: Error) => {
        if (current) setState({ status: "error", items: [], pagination: null, error: err.message || "Failed to load" });
      });
    return () => {
      current = false;
    };
  }, [key, paramsKey, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

export function DataTable<T>({
  list,
  columns,
  gridCols,
  renderRow,
  onPageChange,
  emptyIcon: EmptyIcon = Inbox,
  emptyTitle = "No records found",
  emptyDescription,
}: {
  list: PagedList<T>;
  columns: string[];
  gridCols: string;
  renderRow: (item: T) => React.ReactNode;
  onPageChange: (page: number) => void;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (list.status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-rose-300 py-16 text-center dark:border-rose-800">
        <AlertTriangle className="h-10 w-10 text-rose-400" />
        <p className="max-w-sm text-sm font-medium text-rose-500">{list.error}</p>
        <button
          type="button"
          onClick={list.reload}
          className="rounded-full bg-gold-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gold-500"
        >
          Retry
        </button>
      </div>
    );
  }

  if (list.status === "ready" && list.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-neutral-700">
        <EmptyIcon className="h-10 w-10 text-slate-300" />
        <p className="text-base font-semibold text-slate-600 dark:text-neutral-300">{emptyTitle}</p>
        {emptyDescription && <p className="max-w-sm text-sm text-slate-400">{emptyDescription}</p>}
      </div>
    );
  }

  return (
    <div>
      <div
        className={`hidden rounded-xl bg-slate-100 px-4 py-3 text-xs font-semibold tracking-wide text-slate-500 uppercase sm:grid sm:gap-4 dark:bg-neutral-900 dark:text-neutral-400 ${gridCols}`}
      >
        {columns.map((c) => (
          <span key={c}>{c}</span>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {list.status === "loading"
          ? Array.from({ length: 5 }, (_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
              >
                <div className={`grid grid-cols-1 gap-3 sm:items-center sm:gap-4 ${gridCols}`}>
                  {columns.map((c) => (
                    <div key={c} className="h-4 w-24 max-w-full rounded bg-slate-200 dark:bg-neutral-800" />
                  ))}
                </div>
              </div>
            ))
          : list.items.map(renderRow)}
      </div>
      {list.status === "ready" && (
        <div className="-mt-4">
          <Pagination pagination={list.pagination} onChange={onPageChange} />
        </div>
      )}
    </div>
  );
}

/** Extracts a user-facing message from a thrown API error. */
export function errorMessage(err: unknown, fallback: string) {
  return (err as Error)?.message || fallback;
}

/** A form's text fields as a plain object (file inputs are skipped). */
export function formValues(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {};
  new FormData(form).forEach((value, key) => {
    if (typeof value === "string") out[key] = value;
  });
  return out;
}

export function StatusSelect({ defaultValue = "ACTIVE" }: { defaultValue?: string }) {
  return (
    <Field label="Status">
      <select name="status" defaultValue={defaultValue} className={fieldClass}>
        <option value="ACTIVE">Active</option>
        <option value="INACTIVE">Inactive</option>
      </select>
    </Field>
  );
}

/** Amber "Deactivate" for active rows, emerald "Activate" for inactive ones. */
export function toggleButtonClass(status: string) {
  return `rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
    status === "ACTIVE"
      ? "border-amber-200 text-amber-600 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400"
      : "border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400"
  }`;
}
