"use client";

import { useState } from "react";
import { CreditCard, Plus, QrCode } from "lucide-react";
import { adminPaymentOptionsApi } from "@/lib/admin/api";
import type { AdminPaymentOption, PaymentType } from "@/lib/admin/types";
import { formatDate } from "@/lib/format";
import {
  ActiveBadge,
  AddButton,
  Cell,
  DataTable,
  Field,
  Modal,
  PageHeader,
  StatusSelect,
  dangerRowButtonClass,
  errorMessage,
  fieldClass,
  filterSelectClass,
  rowButtonClass,
  rowClass,
  submitButtonClass,
  toggleButtonClass,
  usePagedList,
} from "@/components/admin/ui";
import { useConfirm, useToast } from "@/components/feedback";

const GRID = "sm:grid-cols-[0.5fr_1.2fr_1fr_1.6fr_0.8fr_1fr_1.2fr]";

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  COD: "Cash on Delivery",
  QR: "QR Payment",
  BANK: "Bank Transfer",
};

export function PaymentOptionsManager() {
  const toast = useToast();
  const confirm = useConfirm();
  const [filters, setFilters] = useState({ status: "", page: 1 });
  const [editing, setEditing] = useState<AdminPaymentOption | "new" | null>(null);
  const list = usePagedList<AdminPaymentOption>(adminPaymentOptionsApi.list, "paymentOptions", {
    ...filters,
    limit: 10,
  });

  async function openEdit(id: string) {
    try {
      setEditing((await adminPaymentOptionsApi.get(id)).data.paymentOption);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load payment option"));
    }
  }

  async function toggleStatus(option: AdminPaymentOption) {
    const next = option.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const ok = await confirm({
      title: next === "INACTIVE" ? "Deactivate this payment option?" : "Activate this payment option?",
      message:
        next === "INACTIVE"
          ? "Customers will no longer be able to select it at checkout."
          : "Customers will be able to select it at checkout again.",
      confirmLabel: next === "INACTIVE" ? "Deactivate" : "Activate",
    });
    if (!ok) return;
    try {
      await adminPaymentOptionsApi.changeStatus(option._id, next);
      toast.success(`Payment option ${next === "ACTIVE" ? "activated" : "deactivated"}`);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update status"));
    }
  }

  async function remove(option: AdminPaymentOption) {
    const ok = await confirm({
      title: "Delete this payment option?",
      message: `This will permanently delete ${option.name || "this payment option"}. This action cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await adminPaymentOptionsApi.remove(option._id);
      toast.success("Payment option deleted");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete payment option"));
    }
  }

  return (
    <>
      <PageHeader
        title="Payment Options"
        description="Configure how customers can pay for orders."
        action={<AddButton label="Add Payment Option" icon={Plus} onClick={() => setEditing("new")} />}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
          className={filterSelectClass}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      <DataTable
        list={list}
        columns={["QR", "Name", "Type", "Description", "Status", "Created", "Actions"]}
        gridCols={GRID}
        emptyIcon={CreditCard}
        emptyTitle="No payment options found"
        emptyDescription="Add a payment option to let customers check out."
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        renderRow={(o) => (
          <div key={o._id} className={rowClass(GRID)}>
            <div>
              {o.qrImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- images come from the API's /uploads
                <img
                  src={o.qrImage}
                  alt=""
                  className="h-10 w-10 rounded-lg border border-slate-200 object-cover dark:border-neutral-700"
                />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-300 dark:bg-neutral-800">
                  <QrCode className="h-4 w-4" />
                </span>
              )}
            </div>
            <p className="font-medium text-slate-900 dark:text-white">{o.name}</p>
            <Cell label="Type">
              <p className="text-sm text-slate-600 dark:text-neutral-300">{PAYMENT_TYPE_LABELS[o.type] ?? o.type}</p>
            </Cell>
            <Cell label="Description">
              <p className="truncate text-sm text-slate-600 dark:text-neutral-300">{o.description || "-"}</p>
            </Cell>
            <Cell label="Status">
              <ActiveBadge status={o.status} />
            </Cell>
            <Cell label="Created">
              <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(o.createdAt)}</p>
            </Cell>
            <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
              <button type="button" onClick={() => openEdit(o._id)} className={rowButtonClass}>
                Edit
              </button>
              <button type="button" onClick={() => toggleStatus(o)} className={toggleButtonClass(o.status)}>
                {o.status === "ACTIVE" ? "Deactivate" : "Activate"}
              </button>
              <button type="button" onClick={() => remove(o)} className={dangerRowButtonClass}>
                Delete
              </button>
            </div>
          </div>
        )}
      />

      {editing && (
        <PaymentOptionForm
          option={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      )}
    </>
  );
}

function PaymentOptionForm({
  option,
  onClose,
  onSaved,
}: {
  option: AdminPaymentOption | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = new FormData();
    new FormData(e.currentTarget).forEach((value, key) => {
      if (key === "qrImage" && (!(value instanceof File) || value.size === 0)) return;
      body.append(key, value);
    });
    setSaving(true);
    try {
      if (option) await adminPaymentOptionsApi.update(option._id, body);
      else await adminPaymentOptionsApi.create(body);
      toast.success(option ? "Payment option updated" : "Payment option created");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, option ? "Failed to update payment option" : "Failed to create payment option"));
      setSaving(false);
    }
  }

  return (
    <Modal title={option ? "Edit Payment Option" : "Add Payment Option"} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <input required name="name" defaultValue={option?.name} className={fieldClass} />
        </Field>
        <Field label="Type">
          <select required name="type" defaultValue={option?.type ?? "COD"} className={fieldClass}>
            {(Object.keys(PAYMENT_TYPE_LABELS) as PaymentType[]).map((t) => (
              <option key={t} value={t}>
                {PAYMENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Description">
          <textarea name="description" rows={2} defaultValue={option?.description ?? ""} className={fieldClass} />
        </Field>
        <Field label="Account Information">
          <textarea
            name="accountInfo"
            rows={2}
            placeholder="Bank name, account number, etc."
            defaultValue={option?.accountInfo ?? ""}
            className={fieldClass}
          />
        </Field>
        <Field label="QR Image (for QR payment)">
          <input type="file" name="qrImage" accept="image/png,image/jpeg,image/webp" className={fieldClass} />
        </Field>
        {option?.qrImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={option.qrImage}
            alt="Current QR code"
            className="h-20 w-20 rounded-lg border border-slate-200 object-cover dark:border-neutral-700"
          />
        )}
        <StatusSelect defaultValue={option?.status} />
        <button type="submit" disabled={saving} className={submitButtonClass}>
          {option ? "Save Changes" : "Create Payment Option"}
        </button>
      </form>
    </Modal>
  );
}
