import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { AdminLoginForm } from "./admin-login-form";

export const metadata: Metadata = { title: { absolute: "Admin Login - Shoply" }, robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-black">
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16 sm:px-6">
        <div className="anim-scale-in rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mb-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-600 text-white">
              <Shield className="h-6 w-6" />
            </span>
            <span className="mt-4 inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:border-neutral-700 dark:text-neutral-400">
              Staff &amp; Admin Portal
            </span>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">Shoply Admin</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
              Sign in with your staff, HR, or admin account
            </p>
          </div>
          <AdminLoginForm />
        </div>
      </main>
    </div>
  );
}
