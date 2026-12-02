import type { Metadata } from "next";
import { PaymentOptionsManager } from "./payment-options-manager";

// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: "Payment Options" };

export default function PaymentOptionsPage() {
  return <PaymentOptionsManager />;
}
