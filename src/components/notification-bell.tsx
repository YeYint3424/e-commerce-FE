"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { Bell, BellOff } from "lucide-react";
import { notificationsApi, paymentsApi } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { AppNotification } from "@/lib/types";
import { useToast } from "./feedback";

// Socket.IO can't go through Next rewrites reliably (websocket upgrade), so it
// connects straight to the API server. The backend's CLIENT_ORIGIN must allow this site.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL ?? "http://localhost:5000";

/** Where a bell reads notifications from and where clicking one leads. */
export interface NotificationSource {
  api: Pick<typeof notificationsApi, "list" | "unreadCount" | "markAsRead" | "markAllAsRead">;
  /** Maps an Order/Payment notification to a page, given the related order id. */
  orderUrl: (orderId: string) => string;
  getPaymentOrder: (paymentId: string) => Promise<string | { _id: string } | null | undefined>;
}

export const customerNotifications: NotificationSource = {
  api: notificationsApi,
  orderUrl: (orderId) => `/voucher/${orderId}`,
  getPaymentOrder: async (id) => {
    const order = (await paymentsApi.get(id)).data.payment.order;
    return typeof order === "object" ? order?._id : order;
  },
};

async function resolveNotificationUrl(n: AppNotification, source: NotificationSource): Promise<string | null> {
  if (n.entityType === "Order" && n.entityId) return source.orderUrl(n.entityId);
  if (n.entityType === "Payment" && n.entityId) {
    const order = await source.getPaymentOrder(n.entityId);
    const orderId = order && typeof order === "object" ? order._id : order;
    return orderId ? source.orderUrl(orderId) : null;
  }
  return null;
}

export function NotificationBell({
  token,
  source = customerNotifications,
}: {
  token: string;
  source?: NotificationSource;
}) {
  const notificationsApi = source.api;
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        notificationsApi.list({ limit: 10 }),
        notificationsApi.unreadCount(),
      ]);
      setItems(listRes.data.notifications);
      setUnread(countRes.data.unreadCount);
    } catch {
      // Non-critical: the bell just stays stale.
    }
  }, [notificationsApi]);

  useEffect(() => {
    // Initial fetch of an external system; setState happens after the await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on("notification:new", (n: AppNotification) => {
      toast.info(n.title);
      refresh();
    });
    return () => {
      socket.disconnect();
    };
  }, [token, refresh, toast]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  async function openItem(n: AppNotification) {
    try {
      await notificationsApi.markAsRead(n._id);
      const url = await resolveNotificationUrl(n, source);
      if (url) {
        setOpen(false);
        router.push(url);
      }
      refresh();
    } catch (err) {
      toast.error((err as Error).message || "Failed to update notification");
    }
  }

  async function markAll() {
    try {
      await notificationsApi.markAllAsRead();
      await refresh();
    } catch (err) {
      toast.error((err as Error).message || "Failed to update notifications");
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          if (!open) refresh();
        }}
        className="relative rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-[1.1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="anim-scale-in absolute top-12 right-0 z-50 max-h-96 w-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <BellOff className="h-6 w-6 text-slate-300" />
              <p className="text-sm text-slate-400">No notifications yet</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Notifications</p>
                <button
                  type="button"
                  onClick={markAll}
                  className="text-xs font-semibold text-gold-600 hover:underline dark:text-gold-400"
                >
                  Mark all read
                </button>
              </div>
              <div className="space-y-1">
                {items.map((n) => (
                  <button
                    key={n._id}
                    type="button"
                    onClick={() => openItem(n)}
                    className={`flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-neutral-800 ${
                      n.isRead ? "" : "bg-gold-50/60 dark:bg-gold-950/30"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-neutral-100">
                      {!n.isRead && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />}
                      {n.title}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-neutral-400">{n.message}</span>
                    <span className="text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
