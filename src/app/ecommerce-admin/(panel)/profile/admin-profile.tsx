"use client";

import { useEffect, useState } from "react";
import { adminSession } from "@/lib/auth";
import { adminProfileApi } from "@/lib/admin/api";
import { ROLE_LABELS } from "@/lib/admin/roles";
import type { User } from "@/lib/types";
import { useAdminUser } from "@/components/admin/admin-shell";
import { Field, PageHeader, errorMessage, fieldClass, submitButtonClass } from "@/components/admin/ui";
import { useToast } from "@/components/feedback";

export function AdminProfile() {
  const toast = useToast();
  const cachedUser = useAdminUser();
  const [user, setUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let current = true;
    adminProfileApi
      .get()
      .then((res) => current && setUser(res.data.user))
      .catch((err) => {
        if (!current) return;
        setUser(adminSession.getUser());
        toast.error(errorMessage(err, "Failed to load profile"));
      });
    return () => {
      current = false;
    };
  }, [toast]);

  const shown = user ?? cachedUser;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      address: String(form.get("address") ?? "").trim(),
    };
    setSaving(true);
    try {
      const res = await adminProfileApi.update(payload);
      setUser(res.data.user);
      // Keeps the top bar's name in sync.
      adminSession.updateCachedUser(res.data.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title="Profile" description="Manage your account information." />
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-6 flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-100 text-xl font-bold text-gold-700 dark:bg-gold-900 dark:text-gold-300">
            {(shown.name || "?").charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-lg font-bold text-slate-900 dark:text-white">{shown.name}</p>
            <p className="text-sm text-slate-500 dark:text-neutral-400">{ROLE_LABELS[shown.role] ?? shown.role}</p>
          </div>
        </div>

        {user ? (
          <form key={user._id + user.name} onSubmit={onSubmit} className="space-y-4">
            <Field label="Name">
              <input required name="name" defaultValue={user.name} className={fieldClass} />
            </Field>
            <Field label="Email">
              <input
                disabled
                readOnly
                value={user.email}
                className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500 outline-none dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-400"
              />
            </Field>
            <Field label="Phone">
              <input name="phone" defaultValue={user.phone ?? ""} className={fieldClass} />
            </Field>
            <Field label="Address">
              <input name="address" defaultValue={user.address ?? ""} className={fieldClass} />
            </Field>
            <button type="submit" disabled={saving} className={submitButtonClass}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-neutral-800" />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
