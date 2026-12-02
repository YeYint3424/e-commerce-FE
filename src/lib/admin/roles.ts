import type { Role } from "../types";

export const ADMIN_BASE = "/ecommerce-admin";
export const ADMIN_PANEL_ROLES: Role[] = ["STAFF", "HR", "ADMIN", "DEFAULT_ADMIN"];

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: "Customer",
  STAFF: "Staff",
  HR: "HR",
  ADMIN: "Admin",
  DEFAULT_ADMIN: "Default Admin",
};

export type AdminNavKey =
  | "dashboard"
  | "orders"
  | "products"
  | "categories"
  | "payment-options"
  | "accounts"
  | "sales-history"
  | "profile";

const OPS: Role[] = ["STAFF", "ADMIN", "DEFAULT_ADMIN"];

/**
 * Single source of truth for which roles may open each admin page. The sidebar
 * and the route guard both read it. The API enforces the same rules server-side.
 */
export const ADMIN_NAV: { key: AdminNavKey; label: string; roles: Role[] }[] = [
  { key: "dashboard", label: "Dashboard", roles: OPS },
  { key: "orders", label: "Orders", roles: OPS },
  { key: "products", label: "Products", roles: OPS },
  { key: "categories", label: "Categories", roles: OPS },
  { key: "payment-options", label: "Payment Options", roles: ["ADMIN", "DEFAULT_ADMIN"] },
  { key: "accounts", label: "Accounts", roles: ["HR", "ADMIN", "DEFAULT_ADMIN"] },
  { key: "sales-history", label: "Sales History", roles: OPS },
  { key: "profile", label: "Profile", roles: ADMIN_PANEL_ROLES },
];

export const adminHref = (key: AdminNavKey) => `${ADMIN_BASE}/${key}`;

export function landingPageFor(role: Role | undefined) {
  return role === "HR" ? adminHref("accounts") : adminHref("dashboard");
}

export function canAccess(role: Role | undefined, key: AdminNavKey) {
  const item = ADMIN_NAV.find((n) => n.key === key);
  return !!role && !!item && item.roles.includes(role);
}

/** Roles a caller may assign when creating an account or changing a role. */
export function assignableRoles(caller: Role): Role[] {
  if (caller === "DEFAULT_ADMIN") return ["STAFF", "HR", "CUSTOMER", "ADMIN"];
  if (caller === "ADMIN") return ["STAFF", "HR", "CUSTOMER"];
  if (caller === "HR") return ["STAFF", "HR"];
  return [];
}

/** Whether a caller may edit/delete/re-role a target account. */
export function canMutateAccount(caller: Role, target: Role) {
  if (target === "DEFAULT_ADMIN") return false;
  if (caller === "HR") return target === "STAFF" || target === "HR";
  return true;
}
