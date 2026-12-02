import type { LucideIcon } from "lucide-react";

export function AuthCard({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-16 sm:px-6">
      <div className="anim-scale-in rounded-3xl border border-slate-200 bg-white p-8 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-500 to-gold-700 text-white">
            <Icon className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">{subtitle}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export const labelClass = "mb-1 block text-sm font-medium text-slate-700 dark:text-neutral-300";
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
