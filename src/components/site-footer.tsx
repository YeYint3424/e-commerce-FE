import Link from "next/link";
import { ShoppingBag } from "lucide-react";

const linkCls = "hover:text-gold-500";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-slate-50 dark:border-neutral-800 dark:bg-black">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-gold-500 to-gold-700 text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            Shoply
          </div>
          <p className="mt-3 text-sm text-slate-500 dark:text-neutral-400">
            Modern essentials, thoughtfully curated and delivered to your door.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-neutral-400">
            <li><Link href="/products" className={linkCls}>All Products</Link></li>
            <li><Link href="/products?sort=newest" className={linkCls}>New Arrivals</Link></li>
            <li><Link href="/cart" className={linkCls}>Cart</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-neutral-400">
            <li><Link href="/login" className={linkCls}>Login</Link></li>
            <li><Link href="/register" className={linkCls}>Register</Link></li>
            <li><Link href="/profile" className={linkCls}>My Profile</Link></li>
            <li><Link href="/voucher-list" className={linkCls}>My Orders</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Support</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-500 dark:text-neutral-400">
            <li>support@shoply.example</li>
            <li>Mon-Fri, 9am - 6pm</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-400 dark:border-neutral-800">
        Shoply. All rights reserved.
      </div>
    </footer>
  );
}
