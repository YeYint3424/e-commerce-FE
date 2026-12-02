"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function FailedDetails() {
  const params = useSearchParams();
  const reason = params.get("reason");
  const orderId = params.get("orderId");

  return (
    <>
      <p className="max-w-md text-sm text-rose-600 dark:text-rose-300">
        {reason || "Something went wrong while processing your payment. Please try again."}
      </p>
      {orderId && (
        <Link
          href={`/payment?orderId=${encodeURIComponent(orderId)}`}
          className="rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
        >
          Retry Payment
        </Link>
      )}
    </>
  );
}
