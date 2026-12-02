import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { XCircle } from "lucide-react";
import { FailedDetails } from "./failed-details";

export const metadata: Metadata = { title: "Payment failed" };

export default function OrderFailedPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-rose-200 bg-rose-50 py-16 text-center dark:border-rose-800 dark:bg-rose-950/40">
        <XCircle className="h-12 w-12 text-rose-500" />
        <p className="text-lg font-semibold text-rose-800 dark:text-rose-200">Payment could not be completed</p>
        <div className="flex flex-col items-center gap-4">
          <Suspense>
            <FailedDetails />
          </Suspense>
          <Link
            href="/products"
            className="rounded-full border border-rose-300 px-5 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-700 dark:text-rose-300 dark:hover:bg-rose-950"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
