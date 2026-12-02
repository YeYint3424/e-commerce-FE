import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductSkeletonGrid } from "@/components/product-card";
import { ProductCatalog } from "./product-catalog";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="anim-fade-up mb-8 flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">All Products</h1>
        <p className="text-sm text-slate-500 dark:text-neutral-400">
          Browse our full catalog and filter to find exactly what you need.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            <ProductSkeletonGrid count={9} />
          </div>
        }
      >
        <ProductCatalog />
      </Suspense>
    </div>
  );
}
