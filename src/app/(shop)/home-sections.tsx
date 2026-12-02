"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shapes } from "lucide-react";
import { categoriesApi, productsApi } from "@/lib/api";
import type { Category, Product } from "@/lib/types";
import { ProductCard, ProductSkeletonGrid } from "@/components/product-card";

type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: T };

export function CategoryGrid() {
  const [state, setState] = useState<Load<Category[]>>({ status: "loading" });

  useEffect(() => {
    categoriesApi
      .list({ limit: 8, status: "ACTIVE" })
      .then((res) => setState({ status: "ok", data: res.data.categories ?? [] }))
      .catch(() => setState({ status: "error", message: "Failed to load categories." }));
  }, []);

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {state.status === "error" && <p className="col-span-full text-center text-sm text-rose-400">{state.message}</p>}
      {state.status === "ok" && state.data.length === 0 && (
        <p className="col-span-full text-center text-sm text-slate-400">No categories yet.</p>
      )}
      {state.status === "ok" &&
        state.data.map((c) => (
          <Link
            key={c._id}
            href={`/products?category=${c._id}`}
            className="anim-fade-up group flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-500/10 to-gold-700/10 text-gold-600 transition-transform group-hover:scale-110 dark:text-gold-400">
              <Shapes className="h-6 w-6" />
            </span>
            <span className="text-sm font-semibold text-slate-700 dark:text-neutral-200">{c.name}</span>
          </Link>
        ))}
    </div>
  );
}

export function ProductRow({ sort }: { sort: string }) {
  const [state, setState] = useState<Load<Product[]>>({ status: "loading" });

  useEffect(() => {
    productsApi
      .list({ limit: 8, sort, status: "ACTIVE" })
      .then((res) => setState({ status: "ok", data: res.data.products ?? [] }))
      .catch((err: Error) => setState({ status: "error", message: err.message }));
  }, [sort]);

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {state.status === "loading" && <ProductSkeletonGrid count={4} />}
      {state.status === "error" && <p className="col-span-full text-center text-sm text-rose-400">{state.message}</p>}
      {state.status === "ok" && state.data.length === 0 && (
        <p className="col-span-full text-center text-sm text-slate-400">No products found.</p>
      )}
      {state.status === "ok" && state.data.map((p) => <ProductCard key={p._id} product={p} />)}
    </div>
  );
}
