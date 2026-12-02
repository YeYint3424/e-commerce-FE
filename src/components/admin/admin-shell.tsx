"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  ShoppingCart,
  Sun,
  Tags,
  User as UserIcon,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { adminSession } from "@/lib/auth";
import { adminNotificationsApi, adminPaymentsApi } from "@/lib/admin/api";
import {
  ADMIN_BASE,
  ADMIN_NAV,
  ADMIN_PANEL_ROLES,
  ROLE_LABELS,
  adminHref,
  canAccess,
  landingPageFor,
  type AdminNavKey,
} from "@/lib/admin/roles";
import { toggleTheme } from "@/lib/theme";
import type { User } from "@/lib/types";
import { NotificationBell, type NotificationSource } from "@/components/notification-bell";
import { PageSpinner } from "@/components/ui";

const ICONS: Record<AdminNavKey, LucideIcon> = {
  dashboard: LayoutDashboard,
  orders: ShoppingCart,
  products: Package,
  categories: Tags,
  "payment-options": CreditCard,
  accounts: Users,
  "sales-history": BarChart2,
  profile: UserIcon,
};

const adminNotifications: NotificationSource = {
  api: adminNotificationsApi,
  orderUrl: (orderId) => `${adminHref("orders")}?orderId=${orderId}`,
  getPaymentOrder: async (id) => (await adminPaymentsApi.get(id)).data.payment.order,
};

const COLLAPSE_KEY = "admin.sidebar.collapsed";
const collapseListeners = new Set<() => void>();

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "true";
  } catch {
    return false;
  }
}

function setCollapsed(value: boolean) {
  try {
    localStorage.setItem(COLLAPSE_KEY, String(value));
  } catch {
    // ignore
  }
  collapseListeners.forEach((l) => l());
}

function useCollapsed() {
  return useSyncExternalStore(
    (l) => {
      collapseListeners.add(l);
      return () => collapseListeners.delete(l);
    },
    readCollapsed,
    () => false,
  );
}

interface AdminContextValue {
  user: User;
  token: string;
}

const AdminContext = createContext<AdminContextValue | null>(null);

/** The signed-in staff member. Only usable inside the admin panel layout. */
export function useAdminUser() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdminUser must be used inside <AdminShell>");
  return ctx.user;
}

function currentNavKey(pathname: string): AdminNavKey | null {
  const segment = pathname.slice(ADMIN_BASE.length + 1).split("/")[0];
  return ADMIN_NAV.some((n) => n.key === segment) ? (segment as AdminNavKey) : null;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const auth = adminSession.useSession();
  const navKey = currentNavKey(pathname);

  const user = auth.status === "authenticated" ? auth.user : null;
  const isStaff = !!user && ADMIN_PANEL_ROLES.includes(user.role);
  const allowed = isStaff && navKey !== null && canAccess(user.role, navKey);

  useEffect(() => {
    if (auth.status === "loading") return;
    if (auth.status === "anonymous" || !isStaff) {
      if (auth.status === "authenticated") adminSession.clear();
      router.replace(`${ADMIN_BASE}/login`);
    } else if (!allowed) {
      // Unknown page, or a page this role can't open: go to the role's home.
      router.replace(landingPageFor(user?.role));
    }
  }, [auth.status, isStaff, allowed, user?.role, router]);

  if (auth.status !== "authenticated" || !user || !allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <PageSpinner />
      </div>
    );
  }

  return (
    <AdminContext.Provider value={{ user, token: auth.token }}>
      <Frame user={user} token={auth.token} activeKey={navKey}>
        {children}
      </Frame>
    </AdminContext.Provider>
  );
}

function Frame({
  user,
  token,
  activeKey,
  children,
}: {
  user: User;
  token: string;
  activeKey: AdminNavKey | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const collapsed = useCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = ADMIN_NAV.filter((item) => item.roles.includes(user.role));
  const hideOnDesktop = collapsed ? "lg:hidden" : "";

  function logout() {
    adminSession.clear();
    router.replace(`${ADMIN_BASE}/login`);
  }

  return (
    <div className="flex min-h-screen bg-slate-100 dark:bg-black">
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 ease-in-out lg:sticky lg:top-0 lg:translate-x-0 dark:border-neutral-800 dark:bg-neutral-900 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 px-4 dark:border-neutral-800">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-800 to-slate-600 text-white dark:from-gold-500 dark:to-gold-700">
            <Shield className="h-5 w-5" />
          </span>
          <span className={`truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white ${hideOnDesktop}`}>
            Shoply Admin
          </span>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="ml-auto rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const Icon = ICONS[item.key];
            const active = item.key === activeKey;
            return (
              <Link
                key={item.key}
                href={adminHref(item.key)}
                title={item.label}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-gold-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className={`truncate ${hideOnDesktop}`}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-3 dark:border-neutral-800">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            <span className={`truncate ${hideOnDesktop}`}>Logout</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="mt-1 hidden w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 lg:flex dark:text-neutral-400 dark:hover:bg-neutral-800"
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5 shrink-0" /> : <PanelLeftClose className="h-5 w-5 shrink-0" />}
            <span className={`truncate ${hideOnDesktop}`}>Collapse</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6 dark:border-neutral-800 dark:bg-black/80">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="ml-auto flex items-center gap-3">
            <NotificationBell token={token} source={adminNotifications} />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              <Sun className="hidden h-5 w-5 dark:block" />
              <Moon className="h-5 w-5 dark:hidden" />
            </button>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pr-3 pl-1 dark:border-neutral-800">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-100 text-xs font-bold text-gold-700 dark:bg-gold-900 dark:text-gold-300">
                {(user.name || "A").charAt(0).toUpperCase()}
              </span>
              <div className="hidden leading-tight sm:block">
                <p className="text-xs font-semibold text-slate-800 dark:text-neutral-100">{user.name || "Account"}</p>
                <p className="text-[11px] text-slate-400 dark:text-neutral-500">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
