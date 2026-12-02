"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Heart, ImageIcon } from "lucide-react";
import { addItem, productToCartItem } from "@/lib/cart";
import { formatCurrency, hasDiscount } from "@/lib/format";
import type { Product } from "@/lib/types";
import { useToast } from "./feedback";

export function ProductCard({ product }: { product: Product }) {
  const toast = useToast();
  const [wishlisted, setWishlisted] = useState(false);
  const image = product.images?.[0];
  const categoryName = typeof product.category === "object" && product.category ? product.category.name : "";
  const discounted = hasDiscount(product);
  const outOfStock = !product.stock || product.stock <= 0;
  const href = `/products/${product._id}`;

  return (
    <article className="group anim-fade-up flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
      <div className="relative aspect-square overflow-hidden">
        <Link href={href} className="block h-full w-full">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element -- images come from the API's /uploads
            <img
              src={image}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-gold-100 via-gold-200 to-amber-100 dark:from-gold-950 dark:via-gold-900 dark:to-neutral-900">
              <ImageIcon className="h-10 w-10 text-gold-300 dark:text-gold-700" />
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setWishlisted((v) => !v)}
          aria-pressed={wishlisted}
          aria-label="Toggle wishlist"
          className={`absolute top-3 right-3 rounded-full bg-white/90 p-2 shadow-sm transition-colors hover:text-rose-500 dark:bg-neutral-900/80 ${
            wishlisted ? "text-rose-500" : "text-slate-500"
          }`}
        >
          <Heart className="h-4 w-4" fill={wishlisted ? "currentColor" : "none"} />
        </button>
        {outOfStock && (
          <span className="absolute top-3 left-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
            Out of Stock
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        {categoryName && (
          <span className="text-xs font-medium tracking-wide text-gold-500 uppercase dark:text-gold-400">
            {categoryName}
          </span>
        )}
        <Link
          href={href}
          className="line-clamp-2 text-sm font-semibold text-slate-800 hover:text-gold-600 dark:text-neutral-100 dark:hover:text-gold-400"
        >
          {product.name}
        </Link>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-lg font-bold text-slate-900 dark:text-white">
            {formatCurrency(discounted ? product.discountPrice : product.price)}
          </span>
          {discounted && <span className="text-sm text-slate-400 line-through">{formatCurrency(product.price)}</span>}
        </div>
        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addItem(productToCartItem(product), 1);
              toast.success(`${product.name} added to cart`);
            }}
            className="flex-1 rounded-full bg-gold-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-neutral-700"
          >
            {outOfStock ? "Out of Stock" : "Add to Cart"}
          </button>
          <Link
            href={href}
            aria-label="View details"
            className="rounded-full border border-slate-200 p-2 text-slate-500 transition-colors hover:border-gold-300 hover:text-gold-600 dark:border-neutral-700"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
        >
          <div className="aspect-square bg-slate-100 dark:bg-neutral-800" />
          <div className="space-y-2 p-4">
            <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-neutral-800" />
            <div className="h-4 w-2/3 rounded bg-slate-100 dark:bg-neutral-800" />
            <div className="h-4 w-1/2 rounded bg-slate-100 dark:bg-neutral-800" />
          </div>
        </div>
      ))}
    </>
  );
}
