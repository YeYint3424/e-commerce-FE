"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminSession } from "@/lib/auth";
import { adminAuthApi } from "@/lib/admin/api";
import { ADMIN_PANEL_ROLES, landingPageFor } from "@/lib/admin/roles";
import { FieldError } from "@/components/ui";
import { useToast } from "@/components/feedback";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:ring-neutral-700";
const labelClass = "mb-1 block text-sm font-medium text-slate-700 dark:text-neutral-300";

export function AdminLoginForm() {
  const router = useRouter();
  const toast = useToast();
  const auth = adminSession.useSession();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  // Already signed in as staff: skip the form.
  const signedInRole = auth.status === "authenticated" ? auth.user?.role : undefined;
  useEffect(() => {
    if (signedInRole && ADMIN_PANEL_ROLES.includes(signedInRole)) router.replace(landingPageFor(signedInRole));
  }, [signedInRole, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    const nextErrors: Record<string, string> = {};
    if (!email || !EMAIL_RE.test(email)) nextErrors.email = "Enter a valid email address";
    if (!password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const res = await adminAuthApi.login({ email, password });
      adminSession.save(res.data);
      toast.success("Welcome back!");
      router.replace(landingPageFor(res.data.user?.role));
    } catch (err) {
      toast.error((err as Error).message || "Login failed");
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className={labelClass}>
            Email
          </label>
          <input id="login-email" name="email" type="email" autoComplete="email" className={inputClass} />
          <FieldError message={errors.email} />
        </div>
        <div>
          <label htmlFor="login-password" className={labelClass}>
            Password
          </label>
          <input id="login-password" name="password" type="password" autoComplete="current-password" className={inputClass} />
          <FieldError message={errors.password} />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-700 disabled:opacity-60 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>
      <p className="mt-6 text-center text-xs text-slate-400 dark:text-neutral-500">
        Admin, staff and HR accounts are provisioned by an administrator. Not staff?{" "}
        <Link href="/login" className="font-semibold text-slate-600 hover:text-slate-900 dark:text-neutral-300 dark:hover:text-white">
          Customer login
        </Link>
      </p>
    </>
  );
}
