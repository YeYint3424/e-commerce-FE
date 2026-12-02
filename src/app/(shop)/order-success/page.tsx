import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSpinner } from "@/components/ui";
import { OrderSuccess } from "./order-success";

export const metadata: Metadata = { title: "Order confirmed" };

export default function OrderSuccessPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<PageSpinner />}>
        <OrderSuccess />
      </Suspense>
    </div>
  );
}
