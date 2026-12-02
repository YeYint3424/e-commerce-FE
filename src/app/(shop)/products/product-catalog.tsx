"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import { categoriesApi, productsApi } from "@/lib/api";
import type { Category, Pagination as PaginationInfo, Product } from "@/lib/types";
import { ProductCard, ProductSkeletonGrid } from "@/components/product-card";
import { Pagination } from "@/components/ui";
import { useToast } from "@/components/feedback";

const filterInput =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-gold-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white";
const filterLabel = "mb-1 block text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-neutral-400";

type Result =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; products: Product[]; pagination?: PaginationInfo };

export function ProductCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const toast = useToast();

  // The URL is the source of truth for filters.
  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const sort = searchParams.get("sort") ?? "newest";
  const page = Number(searchParams.get("page")) || 1;

  const [categories, setCategories] = useState<Category[]>([]);
  const [result, setResult] = useState<Result>({ status: "loading" });
  const [searchDraft, setSearchDraft] = useState(search);
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    // URL changed elsewhere (e.g. header search): sync the input.
    setPrevSearch(search);
    setSearchDraft(search);
  }

  function updateUrl(changes: Record<string, string | number>, resetPage = true) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([k, v]) => {
      const value = String(v);
      if (!value || (k === "sort" && value === "newest") || (k === "page" && value === "1")) params.delete(k);
      else params.set(k, value);
    });
    if (resetPage && !("page" in changes)) params.delete("page");
    const qs = params.toString();
    router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  useEffect(() => {
    categoriesApi
      .list({ limit: 100, status: "ACTIVE" })
      .then((res) => setCategories(res.data.categories ?? []))
      .catch(() => toast.error("Failed to load categories"));
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show skeleton while refetching
    setResult({ status: "loading" });
    productsApi
      .list({ search, category, minPrice, maxPrice, sort, page, limit: 12, status: "ACTIVE" })
      .then((res) => {
        if (!cancelled) setResult({ status: "ok", products: res.data.products ?? [], pagination: res.pagination });
      })
      .catch((err: Error) => {
        if (!cancelled) setResult({ status: "error", message: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [search, category, minPrice, maxPrice, sort, page]);

  // Debounce typing in the sidebar search box.
  useEffect(() => {
    if (searchDraft.trim() === search) return;
    const t = setTimeout(() => updateUrl({ search: searchDraft.trim() }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchDraft]);

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <aside className="anim-fade-up h-fit space-y-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div>
          <label htmlFor="filter-search" className={filterLabel}>
            Search
          </label>
          <input
            id="filter-search"
            type="search"
            placeholder="Search products..."
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            className={filterInput}
          />
        </div>
        <div>
          <label htmlFor="filter-category" className={filterLabel}>
            Category
          </label>
          <select
            id="filter-category"
            value={category}
            onChange={(e) => updateUrl({ category: e.target.value })}
            className={filterInput}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <form
          key={`${minPrice}-${maxPrice}`}
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            updateUrl({ minPrice: String(form.get("minPrice") ?? ""), maxPrice: String(form.get("maxPrice") ?? "") });
          }}
        >
          <span className={filterLabel}>Price Range</span>
          <div className="flex items-center gap-2">
            <input name="minPrice" type="number" min={0} placeholder="Min" aria-label="Minimum price" defaultValue={minPrice} className={filterInput} />
            <span className="text-slate-400">-</span>
            <input name="maxPrice" type="number" min={0} placeholder="Max" aria-label="Maximum price" defaultValue={maxPrice} className={filterInput} />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white hover:opacity-90 dark:bg-gold-600"
          >
            Apply
          </button>
        </form>
        <div>
          <label htmlFor="filter-sort" className={filterLabel}>
            Sort by
          </label>
          <select id="filter-sort" value={sort} onChange={(e) => updateUrl({ sort: e.target.value })} className={filterInput}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </aside>

      <div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {result.status === "loading" && <ProductSkeletonGrid count={9} />}
          {result.status === "error" && (
            <p className="col-span-full text-center text-sm text-rose-400">{result.message}</p>
          )}
          {result.status === "ok" && result.products.length === 0 && (
            <div className="col-span-full flex flex-col items-center gap-3 py-16 text-center">
              <SearchX className="h-10 w-10 text-slate-300" />
              <p className="text-lg font-semibold text-slate-600 dark:text-neutral-300">No products found</p>
              <p className="text-sm text-slate-400">Try adjusting your filters or search term.</p>
            </div>
          )}
          {result.status === "ok" && result.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
        {result.status === "ok" && (
          <Pagination
            pagination={result.pagination}
            onChange={(p) => {
              updateUrl({ page: p }, false);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
      </div>
    </div>
  );
}
