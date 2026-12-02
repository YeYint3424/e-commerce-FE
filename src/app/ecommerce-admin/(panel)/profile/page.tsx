import type { Metadata } from "next";
import { AdminProfile } from "./admin-profile";

// The admin session lives in localStorage, so the server can only render the
// guard's spinner: there is nothing here to validate for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: "Profile" };

export default function AdminProfilePage() {
  return <AdminProfile />;
}
