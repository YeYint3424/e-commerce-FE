import { Suspense } from "react";
import type { Metadata } from "next";
import { PageSpinner } from "@/components/ui";
import { PaymentFlow } from "./payment-flow";

export const metadata: Metadata = { title: "Payment" };

export default function PaymentPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="anim-fade-up text-2xl font-bold text-slate-900 dark:text-white">Payment</h1>
      <Suspense fallback={<PageSpinner />}>
        <PaymentFlow />
      </Suspense>
    </div>
  );
}
