import { Suspense } from "react";
import { PageSpinner } from "@/components/ui";
import { ProductDetail } from "./product-detail";

export default function ProductDetailPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<PageSpinner />}>
        <ProductDetail />
      </Suspense>
    </div>
  );
}
