"use client";

import { useState } from "react";
import { Plus, Tags } from "lucide-react";
import { adminCategoriesApi } from "@/lib/admin/api";
import type { AdminCategory } from "@/lib/admin/types";
import { formatDate } from "@/lib/format";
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
  usePagedList,
} from "@/components/admin/ui";
import { useConfirm, useToast } from "@/components/feedback";

const GRID = "sm:grid-cols-[1.2fr_1.8fr_0.8fr_0.8fr_1fr_1fr]";

export function CategoriesManager() {
  const toast = useToast();
  const confirm = useConfirm();
  const [filters, setFilters] = useState({ search: "", status: "", page: 1 });
  const [editing, setEditing] = useState<AdminCategory | "new" | null>(null);
  const list = usePagedList<AdminCategory>(adminCategoriesApi.list, "categories", { ...filters, limit: 10 });

  async function openEdit(id: string) {
    try {
      setEditing((await adminCategoriesApi.get(id)).data.category);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load category"));
    }
  }

  async function remove(category: AdminCategory) {
    const ok = await confirm({
      title: "Delete this category?",
      message: `This will permanently delete ${category.name || "this category"}. This action cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await adminCategoriesApi.remove(category._id);
      toast.success("Category deleted");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete category"));
    }
  }

  return (
    <>
      <PageHeader
        title="Categories"
        description="Organize products into categories."
        action={<AddButton label="Add Category" icon={Plus} onClick={() => setEditing("new")} />}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Search categories..."
          onSearch={(search) => setFilters((f) => ({ ...f, search, page: 1 }))}
        />
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className={filterSelectClass}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>

      <DataTable
        list={list}
        columns={["Category", "Description", "Product Count", "Status", "Created", "Actions"]}
        gridCols={GRID}
        emptyIcon={Tags}
        emptyTitle="No categories found"
        emptyDescription="Try adjusting your search or filters, or create a new category."
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        renderRow={(c) => (
          <div key={c._id} className={rowClass(GRID)}>
            <Cell label="Category">
              <p className="font-medium text-slate-900 dark:text-white">{c.name}</p>
            </Cell>
            <Cell label="Description">
              <p className="truncate text-sm text-slate-600 dark:text-neutral-300">{c.description || "-"}</p>
            </Cell>
            <Cell label="Product Count">
              <p className="text-sm text-slate-600 dark:text-neutral-300">{c.productCount ?? 0}</p>
            </Cell>
            <Cell label="Status">
              <ActiveBadge status={c.status} />
            </Cell>
            <Cell label="Created">
              <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(c.createdAt)}</p>
            </Cell>
            <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
              <button type="button" onClick={() => openEdit(c._id)} className={rowButtonClass}>
                Edit
              </button>
              <button type="button" onClick={() => remove(c)} className={dangerRowButtonClass}>
                Delete
              </button>
            </div>
          </div>
        )}
      />

      {editing && (
        <CategoryForm
          category={editing === "new" ? null : editing}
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

function CategoryForm({
  category,
  onClose,
  onSaved,
}: {
  category: AdminCategory | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = formValues(e.currentTarget);
    setSaving(true);
    try {
      if (category) await adminCategoriesApi.update(category._id, payload);
      else await adminCategoriesApi.create(payload);
      toast.success(category ? "Category updated" : "Category created");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, category ? "Failed to update category" : "Failed to create category"));
      setSaving(false);
    }
  }

  return (
    <Modal title={category ? "Edit Category" : "Add Category"} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <input required name="name" defaultValue={category?.name} className={fieldClass} />
        </Field>
        <Field label="Description">
          <textarea name="description" rows={3} defaultValue={category?.description} className={fieldClass} />
        </Field>
        <StatusSelect defaultValue={category?.status} />
        <button type="submit" disabled={saving} className={submitButtonClass}>
          {category ? "Save Changes" : "Create Category"}
        </button>
      </form>
    </Modal>
  );
}
