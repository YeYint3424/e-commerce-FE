"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { profileApi } from "@/lib/api";
import { updateCachedUser } from "@/lib/auth";
import { ApiError } from "@/lib/http";
import type { User } from "@/lib/types";
import { FieldError, inputClass, useRequireAuth } from "@/components/ui";
import { useToast } from "@/components/feedback";

const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const labelCls = "mb-1 block text-sm font-medium text-slate-700 dark:text-neutral-300";
const sectionTitle = "text-sm font-bold tracking-wide text-slate-400 uppercase dark:text-neutral-500";
const card = "rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900";
const saveBtn =
  "w-full rounded-xl bg-gold-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-8";

function PasswordInput({ id, name, autoComplete }: { id: string; name: string; autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} className={`${inputClass} pr-11`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-neutral-700"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const auth = useRequireAuth();
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const authed = auth.status === "authenticated";

  useEffect(() => {
    if (!authed) return;
    profileApi
      .get()
      .then((res) => setUser(res.data.user))
      .catch((err: Error) => toast.error(err.message || "Failed to load your profile"));
  }, [authed, toast]);

  async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      address: String(form.get("address") ?? "").trim(),
    };
    const errors: Record<string, string> = {};
    if (!data.name) errors.name = "Full name is required";
    if (data.phone && !PHONE_RE.test(data.phone)) errors.phone = "Enter a valid phone number";
    setProfileErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingProfile(true);
    try {
      const res = await profileApi.update(data);
      setUser(res.data.user);
      updateCachedUser(res.data.user);
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error((err as Error).message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmNewPassword = String(form.get("confirmNewPassword") ?? "");

    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = "Current password is required";
    if (!newPassword || newPassword.length < 6) errors.newPassword = "New password must be at least 6 characters";
    if (newPassword !== confirmNewPassword) errors.confirmNewPassword = "Passwords do not match";
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      await profileApi.changePassword({ currentPassword, newPassword });
      toast.success("Password updated successfully");
      formEl.reset();
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_CREDENTIALS") {
        setPasswordErrors({ currentPassword: "Current password is incorrect" });
      } else {
        toast.error((err as Error).message || "Failed to update password");
      }
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="anim-fade-up text-2xl font-bold text-slate-900 dark:text-white">My Profile</h1>
      <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">Manage your personal information and account security.</p>

      {!user ? (
        <div className={`mt-8 flex items-center justify-center py-16 ${card}`}>
          <Loader2 className="h-6 w-6 animate-spin text-gold-500" />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <section className={card}>
            <div className="mb-6 flex items-center gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gold-100 text-xl font-bold text-gold-700 dark:bg-gold-900 dark:text-gold-300">
                {(user.name || "?").charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-slate-900 dark:text-white">{user.name}</p>
                <p className="truncate text-sm text-slate-500 dark:text-neutral-400">{user.email}</p>
              </div>
            </div>

            <h2 className={sectionTitle}>Personal Information</h2>
            {/* key re-mounts the form with fresh defaults after a save */}
            <form key={JSON.stringify(user)} onSubmit={saveProfile} className="mt-4 space-y-4" noValidate>
              <div>
                <label htmlFor="profile-name" className={labelCls}>Full Name</label>
                <input id="profile-name" name="name" type="text" defaultValue={user.name ?? ""} className={inputClass} />
                <FieldError message={profileErrors.name} />
              </div>
              <div>
                <label htmlFor="profile-email" className={labelCls}>Email</label>
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={user.email ?? ""}
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm text-slate-500 outline-none dark:border-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-400"
                />
                <p className="mt-1 text-xs text-slate-400">Email address cannot be changed.</p>
              </div>

              <h3 className={`pt-2 ${sectionTitle}`}>Contact Information</h3>
              <div>
                <label htmlFor="profile-phone" className={labelCls}>Phone Number</label>
                <input id="profile-phone" name="phone" type="tel" defaultValue={user.phone ?? ""} className={inputClass} />
                <FieldError message={profileErrors.phone} />
              </div>

              <h3 className={`pt-2 ${sectionTitle}`}>Address</h3>
              <div>
                <label htmlFor="profile-address" className={labelCls}>Shipping Address</label>
                <textarea id="profile-address" name="address" rows={2} defaultValue={user.address ?? ""} className={inputClass} />
              </div>

              <button type="submit" disabled={savingProfile} className={saveBtn}>
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>

          <section className={card}>
            <h2 className={sectionTitle}>Change Password</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">Choose a strong password you don&apos;t use elsewhere.</p>
            <form onSubmit={savePassword} className="mt-4 space-y-4" noValidate>
              <div>
                <label htmlFor="current-password" className={labelCls}>Current Password</label>
                <PasswordInput id="current-password" name="currentPassword" autoComplete="current-password" />
                <FieldError message={passwordErrors.currentPassword} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-password" className={labelCls}>New Password</label>
                  <PasswordInput id="new-password" name="newPassword" autoComplete="new-password" />
                  <FieldError message={passwordErrors.newPassword} />
                </div>
                <div>
                  <label htmlFor="confirm-new-password" className={labelCls}>Confirm New Password</label>
                  <PasswordInput id="confirm-new-password" name="confirmNewPassword" autoComplete="new-password" />
                  <FieldError message={passwordErrors.confirmNewPassword} />
                </div>
              </div>
              <button type="submit" disabled={savingPassword} className={saveBtn}>
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
