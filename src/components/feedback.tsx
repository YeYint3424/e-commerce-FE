"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle, Info, X, XCircle } from "lucide-react";

type Variant = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: number;
  message: string;
  variant: Variant;
}

const ICONS = { success: CheckCircle, error: XCircle, warning: AlertTriangle, info: Info };

const STYLES: Record<Variant, string> = {
  success:
    "border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200",
  error: "border-rose-300/60 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/80 dark:text-rose-200",
  warning:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-200",
  info: "border-sky-300/60 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/80 dark:text-sky-200",
};

const DURATIONS: Record<Variant, number> = { success: 3500, error: 4500, warning: 4000, info: 3000 };

interface ConfirmOptions {
  title?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

interface PromptOptions extends ConfirmOptions {
  label?: string;
  placeholder?: string;
  /** When true, an empty answer is rejected with this message. */
  required?: boolean;
  multiline?: boolean;
}

interface FeedbackApi {
  toast: Record<Variant, (message: string) => void>;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
}

type DialogState =
  | (ConfirmOptions & { kind: "confirm"; resolve: (v: boolean) => void })
  | (PromptOptions & { kind: "prompt"; resolve: (v: string | null) => void });

const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useToast() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useToast must be used inside <FeedbackProvider>");
  return ctx.toast;
}

export function useConfirm() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useConfirm must be used inside <FeedbackProvider>");
  return ctx.confirm;
}

/** Asks for a line of text (e.g. a cancellation reason). Resolves null on cancel. */
export function usePrompt() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("usePrompt must be used inside <FeedbackProvider>");
  return ctx.prompt;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [answer, setAnswer] = useState("");
  const [answerError, setAnswerError] = useState("");
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (message: string, variant: Variant) => {
      const id = ++nextId.current;
      setToasts((all) => [...all, { id, message, variant }]);
      setTimeout(() => dismiss(id), DURATIONS[variant]);
    },
    [dismiss],
  );

  const api = useMemo<FeedbackApi>(
    () => ({
      toast: {
        success: (m) => show(m, "success"),
        error: (m) => show(m, "error"),
        warning: (m) => show(m, "warning"),
        info: (m) => show(m, "info"),
      },
      confirm: (options) => new Promise<boolean>((resolve) => setDialog({ ...options, kind: "confirm", resolve })),
      prompt: (options) =>
        new Promise<string | null>((resolve) => {
          setAnswer("");
          setAnswerError("");
          setDialog({ ...options, kind: "prompt", resolve });
        }),
    }),
    [show],
  );

  function closeDialog(accepted: boolean) {
    if (!dialog) return;
    if (dialog.kind === "confirm") {
      dialog.resolve(accepted);
    } else if (!accepted) {
      dialog.resolve(null);
    } else {
      const value = answer.trim();
      if (dialog.required && !value) {
        setAnswerError("This field is required.");
        return;
      }
      dialog.resolve(value);
    }
    setDialog(null);
  }

  const fieldClass =
    "mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-gold-400 focus:ring-2 focus:ring-gold-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:focus:ring-gold-900";

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      <div className="pointer-events-none fixed top-4 right-4 z-[9999] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => {
          const Icon = ICONS[t.variant];
          return (
            <div
              key={t.id}
              role="status"
              className={`toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur ${STYLES[t.variant]}`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="flex-1 text-sm font-medium">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 opacity-60 transition-opacity hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>

      {dialog && (
        <div
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && closeDialog(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            data-feedback-dialog
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                // Tells an admin Modal underneath that this Escape was handled.
                e.preventDefault();
                closeDialog(false);
              }
            }}
            className="anim-scale-in w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900"
          >
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{dialog.title ?? "Are you sure?"}</h3>
            {dialog.message && <p className="mt-2 text-sm text-slate-500 dark:text-neutral-400">{dialog.message}</p>}
            {dialog.kind === "prompt" && (
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  closeDialog(true);
                }}
              >
                <label className="text-sm font-medium text-slate-700 dark:text-neutral-300">
                  {dialog.label ?? "Reason"}
                  {dialog.multiline ? (
                    <textarea
                      autoFocus
                      rows={3}
                      value={answer}
                      placeholder={dialog.placeholder}
                      onChange={(e) => setAnswer(e.target.value)}
                      className={fieldClass}
                    />
                  ) : (
                    <input
                      autoFocus
                      value={answer}
                      placeholder={dialog.placeholder}
                      onChange={(e) => setAnswer(e.target.value)}
                      className={fieldClass}
                    />
                  )}
                </label>
                {answerError && <p className="mt-1 text-xs text-rose-500">{answerError}</p>}
              </form>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => closeDialog(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                {dialog.cancelLabel ?? "Cancel"}
              </button>
              <button
                type="button"
                autoFocus={dialog.kind === "confirm"}
                onClick={() => closeDialog(true)}
                className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
              >
                {dialog.confirmLabel ?? "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
