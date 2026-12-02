import { useSyncExternalStore } from "react";
import type { User } from "./types";
import { createStorageStore } from "./storage-store";

export type AuthState =
  | { status: "loading" }
  | { status: "anonymous" }
  | { status: "authenticated"; token: string; user: User | null };

/**
 * A JWT session persisted in localStorage under two keys (token + cached user).
 * Customers and staff have separate sessions so both can be signed in at once,
 * matching the legacy frontend.
 */
export function createSession(tokenKey: string, userKey: string) {
  const tokenStore = createStorageStore<string | null>(tokenKey, (raw) => raw);
  const userStore = createStorageStore<User | null>(userKey, (raw) => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });

  function getToken(): string | null {
    if (typeof window === "undefined") return null;
    return tokenStore.getSnapshot();
  }

  function getUser(): User | null {
    if (typeof window === "undefined") return null;
    return userStore.getSnapshot();
  }

  function save({ token, user }: { token: string; user: User | null }) {
    userStore.write(JSON.stringify(user));
    tokenStore.write(token);
  }

  function updateCachedUser(fields: Partial<User>) {
    const merged = { ...(getUser() ?? {}), ...fields } as User;
    userStore.write(JSON.stringify(merged));
    tokenStore.emit();
    return merged;
  }

  function clear() {
    userStore.write(null);
    tokenStore.write(null);
  }

  /** `loading` during SSR and hydration, then the real state from localStorage. */
  function useSession(): AuthState {
    const token = useSyncExternalStore(
      tokenStore.subscribe,
      () => tokenStore.getSnapshot() ?? "",
      () => null,
    );
    const user = useSyncExternalStore(userStore.subscribe, userStore.getSnapshot, () => null);

    if (token === null) return { status: "loading" };
    if (token === "") return { status: "anonymous" };
    return { status: "authenticated", token, user };
  }

  return { getToken, getUser, save, updateCachedUser, clear, useSession };
}

export type Session = ReturnType<typeof createSession>;

// Same keys as the legacy frontend, so existing sessions carry over.
export const customerSession = createSession("auth.token", "auth.user");
export const adminSession = createSession("admin.auth.token", "admin.auth.user");

// Customer-session shorthands used across the storefront.
export const getToken = customerSession.getToken;
export const getUser = customerSession.getUser;
export const saveSession = customerSession.save;
export const updateCachedUser = customerSession.updateCachedUser;
export const clearSession = customerSession.clear;
export const useAuth = customerSession.useSession;

/** Only allow same-site relative redirect targets. */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
