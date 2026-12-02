"use client";

import { useEffect, useState } from "react";
import { ImageIcon, Package, Plus } from "lucide-react";
import { adminCategoriesApi, adminProductsApi } from "@/lib/admin/api";
import type { AdminCategory, AdminProduct } from "@/lib/admin/types";
import { formatCurrency, formatDate } from "@/lib/format";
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
  rowButtonClass,
  rowClass,
  submitButtonClass,
  usePagedList,
} from "@/components/admin/ui";
import { useConfirm, useToast } from "@/components/feedback";

const GRID = "sm:grid-cols-[0.5fr_1.6fr_1fr_1fr_0.7fr_0.8fr_1fr_1.2fr]";

export function ProductsManager() {
  const user = useAdminUser();
  const canDelete = user.role === "ADMIN" || user.role === "DEFAULT_ADMIN";
  const toast = useToast();
  const confirm = useConfirm();
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [filters, setFilters] = useState({ search: "", category: "", status: "", page: 1 });
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const list = usePagedList<AdminProduct>(adminProductsApi.list, "products", { ...filters, limit: 10 });

  useEffect(() => {
    adminCategoriesApi
      .list({ status: "ACTIVE", limit: 100 })
      .then((res) => setCategories(res.data.categories))
      .catch((err) => toast.error(errorMessage(err, "Failed to load categories")));
  }, [toast]);

  async function openEdit(id: string) {
    try {
      setEditing((await adminProductsApi.get(id)).data.product);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to load product"));
    }
  }

  async function remove(product: AdminProduct) {
    const ok = await confirm({
      title: "Delete this product?",
      message: `This will permanently delete ${product.name || "this product"}. This action cannot be undone.`,
      confirmLabel: "Delete",
    });
    if (!ok) return;
    try {
      await adminProductsApi.remove(product._id);
      toast.success("Product deleted");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete product"));
    }
  }

  const setFilter = (key: "category" | "status") => (e: React.ChangeEvent<HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value, page: 1 }));

  return (
    <>
      <PageHeader
        title="Products"
        description="Manage catalog items, stock, and pricing."
        action={<AddButton label="Add Product" icon={Plus} onClick={() => setEditing("new")} />}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <SearchInput
          placeholder="Search products..."
          onSearch={(search) => setFilters((f) => ({ ...f, search, page: 1 }))}
        />
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={setFilter("category")}
          className={filterSelectClass}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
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
        columns={["Image", "Product", "Category", "Price", "Stock", "Status", "Created", "Actions"]}
        gridCols={GRID}
        emptyIcon={Package}
        emptyTitle="No products found"
        emptyDescription="Try adjusting your search or filters, or add a new product."
        onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
        renderRow={(p) => (
          <div key={p._id} className={rowClass(GRID)}>
            <div>
              {p.images?.[0] ? (
                // eslint-disable-next-line @next/next/no-img-element -- images come from the API's /uploads
                <img src={p.images[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-300 dark:bg-neutral-800">
                  <ImageIcon className="h-4 w-4" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-slate-900 dark:text-white">{p.name}</p>
              <p className="truncate text-xs text-slate-400">{p.sku}</p>
            </div>
            <Cell label="Category">
              <p className="text-sm text-slate-600 dark:text-neutral-300">{p.category?.name ?? "-"}</p>
            </Cell>
            <Cell label="Price">
              <p className="text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(p.discountPrice || p.price)}
                </span>{" "}
                {!!p.discountPrice && <span className="text-xs text-slate-400 line-through">{formatCurrency(p.price)}</span>}
              </p>
            </Cell>
            <Cell label="Stock">
              <p
                className={`text-sm ${p.stock === 0 ? "font-semibold text-rose-500" : "text-slate-600 dark:text-neutral-300"}`}
              >
                {p.stock}
              </p>
            </Cell>
            <Cell label="Status">
              <ActiveBadge status={p.status} />
            </Cell>
            <Cell label="Created">
              <p className="text-sm text-slate-500 dark:text-neutral-400">{formatDate(p.createdAt)}</p>
            </Cell>
            <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-0">
              <button type="button" onClick={() => openEdit(p._id)} className={rowButtonClass}>
                Edit
              </button>
              {canDelete && (
                <button type="button" onClick={() => remove(p)} className={dangerRowButtonClass}>
                  Delete
                </button>
              )}
            </div>
          </div>
        )}
      />

      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          categories={categories}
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

/** Multipart body for the API: drops empty file slots and an empty discount. */
function buildFormData(form: HTMLFormElement) {
  const out = new FormData();
  new FormData(form).forEach((value, key) => {
    if (key === "images") {
      if (value instanceof File && value.size > 0) out.append("images", value);
    } else if (!(key === "discountPrice" && value === "")) {
      out.append(key, value);
    }
  });
  return out;
}

function ProductForm({
  product,
  categories,
  onClose,
  onSaved,
}: {
  product: AdminProduct | null;
  categories: AdminCategory[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  // An inactive category isn't in the ACTIVE list, but the product may still use it.
  const options =
    product?.category && !categories.some((c) => c._id === product.category?._id)
      ? [{ _id: product.category._id, name: product.category.name }, ...categories]
      : categories;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = buildFormData(e.currentTarget);
    setSaving(true);
    try {
      if (product) await adminProductsApi.update(product._id, body);
      else await adminProductsApi.create(body);
      toast.success(product ? "Product updated" : "Product created");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err, product ? "Failed to update product" : "Failed to create product"));
      setSaving(false);
    }
  }

  return (
    <Modal title={product ? "Edit Product" : "Add Product"} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Name">
          <input required name="name" defaultValue={product?.name} className={fieldClass} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select required name="category" defaultValue={product?.category?._id ?? ""} className={fieldClass}>
              {!product && (
                <option value="" disabled>
                  Select...
                </option>
              )}
              {options.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="SKU (optional)">
            <input name="sku" defaultValue={product?.sku ?? ""} className={fieldClass} />
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Price">
            <input required type="number" min="0" step="0.01" name="price" defaultValue={product?.price} className={fieldClass} />
          </Field>
          <Field label="Discount Price">
            <input
              type="number"
              min="0"
              step="0.01"
              name="discountPrice"
              defaultValue={product?.discountPrice || ""}
              className={fieldClass}
            />
          </Field>
          <Field label="Stock">
            <input required type="number" min="0" step="1" name="stock" defaultValue={product?.stock ?? 0} className={fieldClass} />
          </Field>
        </div>
        <Field label="Description">
          <textarea name="description" rows={3} defaultValue={product?.description ?? ""} className={fieldClass} />
        </Field>
        <Field label="Images">
          <input type="file" name="images" accept="image/png,image/jpeg,image/webp" multiple className={fieldClass} />
        </Field>
        {!!product?.images?.length && (
          <div className="space-y-1">
            <div className="flex flex-wrap gap-2">
              {product.images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img}
                  src={img}
                  alt=""
                  className="h-14 w-14 rounded-lg border border-slate-200 object-cover dark:border-neutral-700"
                />
              ))}
            </div>
            <p className="text-xs text-slate-400">Uploading new images will replace the current ones.</p>
          </div>
        )}
        <StatusSelect defaultValue={product?.status} />
        <button type="submit" disabled={saving} className={submitButtonClass}>
          {product ? "Save Changes" : "Create Product"}
        </button>
      </form>
    </Modal>
  );
}
