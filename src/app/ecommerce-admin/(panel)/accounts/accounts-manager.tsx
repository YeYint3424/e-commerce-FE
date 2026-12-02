"use client";

import { useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { accountsApi } from "@/lib/admin/api";
import { ROLE_LABELS, assignableRoles, canMutateAccount } from "@/lib/admin/roles";
import type { Account } from "@/lib/admin/types";
import type { Role } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { useAdminUser } from "@/components/admin/admin-shell";
import {
  ActiveBadge,
  AddButton,
  Cell,
  DataTable,
  Field,
  Modal,
  PageHeader,
  SearchInput,
  StatusSelect,
  dangerRowButtonClass,
  errorMessage,
  fieldClass,
  filterSelectClass,
  formValues,
  rowButtonClass,
  rowClass,
  submitButtonClass,
  toggleButtonClass,
  usePagedList,
} from "@/components/admin/ui";
import { useConfirm, useToast } from "@/components/feedback";

const GRID = "sm:grid-cols-[1.2fr_1.6fr_0.8fr_0.8fr_1fr_1.6fr]";
const FILTER_ROLES: Role[] = ["STAFF", "HR", "ADMIN", "DEFAULT_ADMIN", "CUSTOMER"];

type ModalState =
  | { kind: "create" }
  | { kind: "edit"; account: Account }
  | { kind: "view"; account: Account }
  | { kind: "role"; account: Account }
  | null;

export function AccountsManager() {
  const caller = useAdminUser();
  const toast = useToast();
  const confirm = useConfirm();
  const [filters, setFilters] = useState({ search: "", role: "", status: "", page: 1 });
  const [modal, setModal] = useState<ModalState>(null);
  const list = usePagedList<Account>(accountsApi.list, "accounts", { ...filters, limit: 10 });

  const done = () => {
    setModal(null);
    list.reload();
  };

  async function openFresh(id: string, kind: "edit" | "view") {
    try {
      setModal({ kind, account: (await accountsApi.get(id)).data.account });
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load account"));
    }
  }

  async function toggleStatus(account: Account) {
    const next = account.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const ok = await confirm({
      title: next === "INACTIVE" ? "Deactivate this account?" : "Activate this account?",
      message: next === "INACTIVE" ? "The user will no longer be able to log in." : "The user will regain access to log in.",
      confirmLabel: next === "INACTIVE" ? "Deactivate" : "Activate",
    });
    if (!ok) return;
    try {
      await accountsApi.changeStatus(account._id, next);
      toast.success(`Account ${next === "ACTIVE" ? "activated" : "deactivated"}`);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update status"));
    }
  }

  async function remove(account: Account) {
    const ok = await confirm({
      title: "Delete this account?",
      message: `This will permanently delete ${account.name || "this account"}. This action cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await accountsApi.remove(account._id);
      toast.success("Account deleted");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete account"));
    }
  }

  const setFilter = (key: "role" | "status") => (e: React.ChangeEvent<HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }));

  return (
    <>
      <PageHeader
        title="Accounts"
        description="Manage staff, HR, and admin accounts."
        action={<AddButton label="Create Account" icon={UserPlus} onClick={() => setModal({ kind: "create" })} />}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Search by name or email..."
          onSearch={(search) => setFilters((f) => ({ ...f, search, page: 1 }))}
        />
        <select aria-label="Filter by role" value={filters.role} onChange={setFilter("role")} className={filterSelectClass}>
          <option value="">All Roles</option>
          {FILTER_ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={setFilter("status")}
          className={filterSelectClass}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      <DataTable
        list={list}
        columns={["Name", "Email", "Role", "Status", "Created", "Actions"]}
        gridCols={GRID}
        emptyIcon={Users}
        emptyTitle="No accounts found"
        emptyDescription="Try adjusting your search or filters."
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        renderRow={(a) => (
          <div key={a._id} className={rowClass(GRID)}>
            <Cell label="Name">
              <p className="font-medium text-slate-900 dark:text-white">{a.name}</p>
            </Cell>
            <Cell label="Email">
              <p className="truncate text-sm text-slate-600 dark:text-neutral-300">{a.email}</p>
            </Cell>
            <Cell label="Role">
              <p className="text-sm text-slate-600 dark:text-neutral-300">{ROLE_LABELS[a.role] ?? a.role}</p>
            </Cell>
            <Cell label="Status">
              <ActiveBadge status={a.status} />
            </Cell>
            <Cell label="Created">
              <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(a.createdAt)}</p>
            </Cell>
            <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
              {canMutateAccount(caller.role, a.role) ? (
                <>
                  <button type="button" onClick={() => openFresh(a._id, "edit")} className={rowButtonClass}>
                    Edit
                  </button>
                  <button type="button" onClick={() => setModal({ kind: "role", account: a })} className={rowButtonClass}>
                    Change Role
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleStatus(a)}
                    className={toggleButtonClass(a.status)}
                  >
                    {a.status === "ACTIVE" ? "Deactivate" : "Activate"}
                  </button>
                  <button type="button" onClick={() => remove(a)} className={dangerRowButtonClass}>
                    Delete
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => openFresh(a._id, "view")} className={rowButtonClass}>
                  View
                </button>
              )}
            </div>
          </div>
        )}
      />

      {modal?.kind === "create" && <CreateAccountForm roles={assignableRoles(caller.role)} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.kind === "edit" && <EditAccountForm account={modal.account} onClose={() => setModal(null)} onSaved={done} />}
      {modal?.kind === "role" && (
        <RoleForm account={modal.account} roles={assignableRoles(caller.role)} onClose={() => setModal(null)} onSaved={done} />
      )}
      {modal?.kind === "view" && <AccountDetails account={modal.account} onClose={() => setModal(null)} />}
    </>
  );
}

interface FormProps {
  onClose: () => void;
  onSaved: () => void;
}

/** Shared submit plumbing: disable while saving, toast on success/failure. */
function useSubmit(action: (values: Record<string, string>) => Promise<unknown>, success: string, failure: string, onSaved: () => void) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      await action(formValues(e.currentTarget));
      toast.success(success);
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, failure));
      setSaving(false);
    }
  }
  return { saving, onSubmit };
}

function RoleOptions({ roles }: { roles: Role[] }) {
  return roles.map((r) => (
    <option key={r} value={r}>
      {ROLE_LABELS[r]}
    </option>
  ));
}

function CreateAccountForm({ roles, onClose, onSaved }: FormProps & { roles: Role[] }) {
  const { saving, onSubmit } = useSubmit(
    (values) => accountsApi.create(values),
    "Account created",
    "Failed to create account",
    onSaved,
  );
  return (
    <Modal title="Create Account" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <input required name="name" className={fieldClass} />
        </Field>
        <Field label="Email">
          <input required type="email" name="email" className={fieldClass} />
        </Field>
        <Field label="Password">
          <input required type="password" minLength={6} name="password" autoComplete="new-password" className={fieldClass} />
        </Field>
        <Field label="Role">
          <select name="role" defaultValue={roles[0]} className={fieldClass}>
            <RoleOptions roles={roles} />
          </select>
        </Field>
        <Field label="Phone (optional)">
          <input name="phone" className={fieldClass} />
        </Field>
        <Field label="Address (optional)">
          <input name="address" className={fieldClass} />
        </Field>
        <button type="submit" disabled={saving} className={submitButtonClass}>
          Create Account
        </button>
      </form>
    </Modal>
  );
}

function EditAccountForm({ account, onClose, onSaved }: FormProps & { account: Account }) {
  const { saving, onSubmit } = useSubmit(
    (values) => accountsApi.update(account._id, values),
    "Account updated",
    "Failed to update account",
    onSaved,
  );
  return (
    <Modal title="Edit Account" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <input required name="name" defaultValue={account.name} className={fieldClass} />
        </Field>
        <Field label="Email">
          <input required type="email" name="email" defaultValue={account.email} className={fieldClass} />
        </Field>
        <Field label="Phone">
          <input name="phone" defaultValue={account.phone ?? ""} className={fieldClass} />
        </Field>
        <Field label="Address">
          <input name="address" defaultValue={account.address ?? ""} className={fieldClass} />
        </Field>
        <StatusSelect defaultValue={account.status} />
        <button type="submit" disabled={saving} className={submitButtonClass}>
          Save Changes
        </button>
      </form>
    </Modal>
  );
}

function RoleForm({ account, roles, onClose, onSaved }: FormProps & { account: Account; roles: Role[] }) {
  const { saving, onSubmit } = useSubmit(
    (values) => accountsApi.changeRole(account._id, values.role as Role),
    "Role updated",
    "Failed to update role",
    onSaved,
  );
  return (
    <Modal title="Change Role" onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="New Role">
          <select name="role" defaultValue={roles.includes(account.role) ? account.role : roles[0]} className={fieldClass}>
            <RoleOptions roles={roles} />
          </select>
        </Field>
        <button type="submit" disabled={saving} className={submitButtonClass}>
          Update Role
        </button>
      </form>
    </Modal>
  );
}

function AccountDetails({ account, onClose }: { account: Account; onClose: () => void }) {
  const rows: [string, React.ReactNode][] = [
    ["Name", account.name],
    ["Email", account.email],
    ["Role", ROLE_LABELS[account.role] ?? account.role],
    ["Status", <ActiveBadge key="s" status={account.status} />],
    ["Phone", account.phone || "-"],
    ["Address", account.address || "-"],
    ["Created", formatDate(account.createdAt)],
  ];
  return (
    <Modal title="Account Details" onClose={onClose}>
      <div className="space-y-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <p className="text-slate-400">{label}</p>
            <div className="font-medium text-slate-900 dark:text-white">{value}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-500 dark:bg-neutral-800 dark:text-neutral-400">
        You do not have permission to modify this account.
      </p>
    </Modal>
  );
}
