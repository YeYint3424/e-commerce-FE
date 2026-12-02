import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageSpinner } from "@/components/ui";
import { VoucherDetail } from "./voucher-detail";

export default function VoucherPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/voucher-list"
        className="inline-flex items-center gap-2 text-sm font-medium text-gold-600 hover:text-gold-500 dark:text-gold-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to My Orders
      </Link>
      <Suspense fallback={<PageSpinner />}>
        <VoucherDetail />
      </Suspense>
    </div>
  );
}
