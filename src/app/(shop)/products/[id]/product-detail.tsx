"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ImageIcon, PackageX } from "lucide-react";
import { productsApi } from "@/lib/api";
import { addItem, productToCartItem } from "@/lib/cart";
import { formatCurrency, hasDiscount } from "@/lib/format";
import type { Product } from "@/lib/types";
import { PageSpinner } from "@/components/ui";
import { useToast } from "@/components/feedback";

type State = { status: "loading" } | { status: "missing" } | { status: "ok"; product: Product };

const qtyBtn =
  "h-9 w-9 rounded-full border border-slate-200 text-slate-600 hover:border-gold-300 hover:text-gold-600 disabled:opacity-40 dark:border-neutral-700";

function Gallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl bg-gradient-to-br from-gold-100 via-gold-200 to-amber-100 dark:from-gold-950 dark:via-gold-900 dark:to-neutral-900">
        <ImageIcon className="h-16 w-16 text-gold-300 dark:text-gold-700" />
      </div>
    );
  }
  return (
    <>
      <div className="aspect-square overflow-hidden rounded-3xl border border-slate-200 dark:border-neutral-800">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[active]} alt={name} className="h-full w-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              aria-label={`Show image ${i + 1}`}
              onClick={() => setActive(i)}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border ${
                i === active ? "border-gold-500" : "border-slate-200 dark:border-neutral-700"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<State>({ status: "loading" });
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    productsApi
      .get(id)
      .then((res) => {
        setState({ status: "ok", product: res.data.product });
        document.title = `${res.data.product.name} - Shoply`;
      })
      .catch(() => setState({ status: "missing" }));
  }, [id]);

  if (state.status === "loading") return <PageSpinner />;

  if (state.status === "missing") {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        <PackageX className="h-14 w-14 text-slate-300" />
        <h1 className="text-2xl font-bold text-slate-700 dark:text-neutral-200">Product not found</h1>
        <p className="text-sm text-slate-400">The product you&apos;re looking for doesn&apos;t exist or has been removed.</p>
        <Link href="/products" className="rounded-full bg-gold-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gold-500">
          Back to Products
        </Link>
      </div>
    );
  }

  const { product } = state;
  const discounted = hasDiscount(product);
  const outOfStock = !product.stock || product.stock <= 0;
  const categoryName = typeof product.category === "object" && product.category ? product.category.name : "";

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="anim-fade-up">
        <Gallery images={product.images ?? []} name={product.name} />
      </div>
      <div className="anim-fade-up flex flex-col gap-4">
        <span className="text-xs font-semibold tracking-wide text-gold-500 uppercase dark:text-gold-400">{categoryName}</span>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{product.name}</h1>
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(discounted ? product.discountPrice : product.price)}
          </span>
          {discounted && <span className="text-lg text-slate-400 line-through">{formatCurrency(product.price)}</span>}
        </div>
        <span className={`text-sm font-semibold ${outOfStock ? "text-rose-500" : "text-emerald-500"}`}>
          {outOfStock ? "Out of stock" : `${product.stock} in stock`}
        </span>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-neutral-300">
          {product.description || "No description available."}
        </p>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-slate-700 dark:text-neutral-300">Quantity</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Decrease quantity"
              className={qtyBtn}
              disabled={outOfStock || quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
            <button
              type="button"
              aria-label="Increase quantity"
              className={qtyBtn}
              disabled={outOfStock || quantity >= product.stock}
              onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
            >
              +
            </button>
          </div>
        </div>

        <div className="mt-2 flex gap-3">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addItem(productToCartItem(product), quantity);
              toast.success(`${product.name} added to cart`);
            }}
            className="flex-1 rounded-xl bg-gold-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-neutral-700"
          >
            {outOfStock ? "Out of Stock" : "Add to Cart"}
          </button>
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              addItem(productToCartItem(product), quantity);
              router.push("/cart");
            }}
            className="flex-1 rounded-xl border border-gold-600 py-3 text-sm font-semibold text-gold-600 transition-colors hover:bg-gold-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400 dark:hover:bg-gold-950"
          >
            {outOfStock ? "Out of Stock" : "Buy Now"}
          </button>
        </div>
      </div>
    </div>
  );
}
