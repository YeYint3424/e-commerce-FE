"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Menu, Moon, Search, ShoppingBag, ShoppingCart, Sun } from "lucide-react";
import { clearSession, useAuth } from "@/lib/auth";
import { toggleTheme } from "@/lib/theme";
import { getTotals, useCart } from "@/lib/cart";
import { NotificationBell } from "./notification-bell";

function navLinkClass(active: boolean) {
  return active
    ? "font-semibold text-gold-600 dark:text-gold-400"
    : "text-slate-600 transition-colors hover:text-gold-600 dark:text-neutral-300 dark:hover:text-gold-400";
}

function SearchForm({ className }: { className: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("search") ?? "";

  return (
    <form
      // Re-mount when the URL's search term changes so the input reflects it.
      key={current}
      role="search"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("search") ?? "").trim();
        const params = new URLSearchParams(searchParams.toString());
        if (value) params.set("search", value);
        else params.delete("search");
        params.delete("page");
        const qs = params.toString();
        router.push(`/products${qs ? `?${qs}` : ""}`);
      }}
    >
      <Search className="h-4 w-4 text-slate-400" />
      <input
        name="search"
        type="search"
        defaultValue={current}
        placeholder="Search products..."
        aria-label="Search products"
        className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:text-white"
      />
    </form>
  );
}

function AuthArea() {
  const auth = useAuth();
  const router = useRouter();

  if (auth.status === "loading") return <div className="h-8 w-16" />;
  if (auth.status === "anonymous") {
    return (
      <Link
        href="/login"
        className="rounded-full bg-gold-600 px-4 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-gold-500"
      >
        Login
      </Link>
    );
  }
  const linkCls =
    "text-sm font-medium text-slate-600 transition-colors hover:text-gold-600 dark:text-neutral-300 dark:hover:text-gold-400";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="hidden text-sm font-medium text-slate-700 sm:inline dark:text-neutral-200">
        {auth.user?.name ?? "Account"}
      </span>
      <Link href="/profile" className={linkCls}>
        My Profile
      </Link>
      <Link href="/voucher-list" className={linkCls}>
        My Orders
      </Link>
      <button
        type="button"
        onClick={() => {
          clearSession();
          router.push("/");
        }}
        className="rounded-full border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-rose-300 hover:text-rose-600 dark:border-neutral-700 dark:text-neutral-300"
      >
        Logout
      </button>
    </div>
  );
}

const searchBoxClass =
  "flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100/70 px-4 py-2 dark:border-neutral-700 dark:bg-neutral-900";

export function SiteHeader() {
  const pathname = usePathname();
  const auth = useAuth();
  const cart = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const totalItems = cart ? getTotals(cart).totalItems : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-neutral-800 dark:bg-black/80">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-gold-500 to-gold-700 text-white">
            <ShoppingBag className="h-5 w-5" />
          </span>
          Shoply
        </Link>
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          <Link href="/" className={navLinkClass(pathname === "/")}>
            Home
          </Link>
          <Link href="/products" className={navLinkClass(pathname === "/products")}>
            Products
          </Link>
        </nav>
        <Suspense fallback={<div className="hidden max-w-md flex-1 md:block" />}>
          <SearchForm className={`hidden max-w-md flex-1 md:flex ${searchBoxClass}`} />
        </Suspense>
        <div className="ml-auto flex items-center gap-3">
          {auth.status === "authenticated" && <NotificationBell token={auth.token} />}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <Sun className="hidden h-5 w-5 dark:block" />
            <Moon className="h-5 w-5 dark:hidden" />
          </button>
          <Link
            href="/cart"
            aria-label="View cart"
            className="relative rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <ShoppingCart className="h-5 w-5" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex min-w-[1.1rem] items-center justify-center rounded-full bg-gold-700 px-1 text-[10px] font-bold text-white">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </Link>
          <div className="hidden sm:block">
            <AuthArea />
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
      {menuOpen && (
        <div className="border-t border-slate-200 lg:hidden dark:border-neutral-800">
          <div className="flex flex-col gap-4 px-4 py-4 sm:px-6">
            <Suspense fallback={null}>
              <SearchForm className={searchBoxClass} />
            </Suspense>
            <Link href="/" onClick={() => setMenuOpen(false)} className={`${navLinkClass(pathname === "/")} text-sm`}>
              Home
            </Link>
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className={`${navLinkClass(pathname === "/products")} text-sm`}
            >
              Products
            </Link>
            <div className="border-t border-slate-200 pt-3 sm:hidden dark:border-neutral-800">
              <AuthArea />
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
