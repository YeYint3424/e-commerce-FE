import { Suspense } from "react";
import type { Metadata } from "next";
import { OrdersManager } from "./orders-manager";

// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <Suspense>
      <OrdersManager />
    </Suspense>
  );
}
