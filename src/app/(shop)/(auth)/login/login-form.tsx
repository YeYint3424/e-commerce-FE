"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authApi } from "@/lib/api";
import { safeNext, saveSession } from "@/lib/auth";
import { FieldError, inputClass, primaryButtonClass } from "@/components/ui";
import { useToast } from "@/components/feedback";
import { EMAIL_RE, labelClass } from "../auth-card";

export function LoginForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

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
      const res = await authApi.login({ email, password });
      saveSession(res.data);
      toast.success("Welcome back!");
      router.replace(safeNext(next));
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
        <button type="submit" disabled={submitting} className={`w-full ${primaryButtonClass}`}>
          {submitting ? "Signing in..." : "Login"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-neutral-400">
        Don&apos;t have an account?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-semibold text-gold-600 hover:text-gold-500 dark:text-gold-400"
        >
          Register
        </Link>
      </p>
    </>
  );
}
