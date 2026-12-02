import type { Metadata } from "next";
import { SalesHistory } from "./sales-history";

// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: "Sales History" };

export default function SalesHistoryPage() {
  return <SalesHistory />;
}
