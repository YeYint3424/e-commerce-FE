"use client";

import { useCallback } from "react";
import { ordersApi } from "@/lib/api";
import { useConfirm, useToast } from "./feedback";

export const PDF_ELIGIBLE_STATUSES = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "COMPLETED"];

/** Confirm, cancel the order, then run `onSuccess` (usually a reload). */
export function useCancelOrder() {
  const confirm = useConfirm();
  const toast = useToast();

  return useCallback(
    async (orderId: string, onSuccess?: () => unknown) => {
      const ok = await confirm({
        title: "Cancel this order?",
        message: "This will cancel the order and restore stock. This action cannot be undone.",
        confirmLabel: "Cancel Order",
        cancelLabel: "Keep Order",
      });
      if (!ok) return;
      try {
        await ordersApi.cancel(orderId);
        toast.success("Order cancelled");
        await onSuccess?.();
      } catch (err) {
        toast.error((err as Error).message || "Failed to cancel order");
      }
    },
    [confirm, toast],
  );
}
