"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authApi } from "@/lib/api";
import { safeNext, saveSession } from "@/lib/auth";
import { FieldError, inputClass, primaryButtonClass } from "@/components/ui";
import { useToast } from "@/components/feedback";
import { EMAIL_RE, labelClass } from "../auth-card";

export function RegisterForm() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  const toast = useToast();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "");
    const data = {
      name: get("name").trim(),
      email: get("email").trim(),
      password: get("password"),
      phone: get("phone").trim(),
      address: get("address").trim(),
    };
    const confirmPassword = get("confirmPassword");

    const nextErrors: Record<string, string> = {};
    if (!data.name) nextErrors.name = "Name is required";
    if (!data.email || !EMAIL_RE.test(data.email)) nextErrors.email = "Enter a valid email address";
    if (!data.password || data.password.length < 6) nextErrors.password = "Password must be at least 6 characters";
    if (data.password !== confirmPassword) nextErrors.confirmPassword = "Passwords do not match";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      const res = await authApi.register(data);
      saveSession(res.data);
      toast.success("Account created!");
      router.replace(safeNext(next));
    } catch (err) {
      toast.error((err as Error).message || "Registration failed");
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="register-name" className={labelClass}>Full Name</label>
          <input id="register-name" name="name" type="text" autoComplete="name" className={inputClass} />
          <FieldError message={errors.name} />
        </div>
        <div>
          <label htmlFor="register-email" className={labelClass}>Email</label>
          <input id="register-email" name="email" type="email" autoComplete="email" className={inputClass} />
          <FieldError message={errors.email} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="register-password" className={labelClass}>Password</label>
            <input id="register-password" name="password" type="password" autoComplete="new-password" className={inputClass} />
            <FieldError message={errors.password} />
          </div>
          <div>
            <label htmlFor="register-confirm" className={labelClass}>Confirm</label>
            <input id="register-confirm" name="confirmPassword" type="password" autoComplete="new-password" className={inputClass} />
            <FieldError message={errors.confirmPassword} />
          </div>
        </div>
        <div>
          <label htmlFor="register-phone" className={labelClass}>Phone (optional)</label>
          <input id="register-phone" name="phone" type="tel" autoComplete="tel" className={inputClass} />
        </div>
        <div>
          <label htmlFor="register-address" className={labelClass}>Address (optional)</label>
          <input id="register-address" name="address" type="text" autoComplete="street-address" className={inputClass} />
        </div>
        <button type="submit" disabled={submitting} className={`w-full ${primaryButtonClass}`}>
          {submitting ? "Creating account..." : "Create Account"}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500 dark:text-neutral-400">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-semibold text-gold-600 hover:text-gold-500 dark:text-gold-400"
        >
          Login
        </Link>
      </p>
    </>
  );
}
