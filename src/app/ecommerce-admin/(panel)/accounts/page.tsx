import type { Metadata } from "next";
import { AccountsManager } from "./accounts-manager";

// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: "Accounts" };

export default function AccountsPage() {
  return <AccountsManager />;
}
