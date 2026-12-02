import type { ApiResponse } from "./types";
import { customerSession, type Session } from "./auth";

export class ApiError extends Error {
  status: number;
  code?: string;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
    this.code = (payload as { error?: { code?: string } } | null)?.error?.code;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;

export function buildQuery(params: Query = {}): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

/** An API client that authenticates with the given session's token. */
export function createHttpClient(session: Session) {
  async function send(path: string, init: RequestInit): Promise<Response> {
    const token = session.getToken();
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);

    try {
      return await fetch(`/api${path}`, { ...init, headers });
    } catch {
      throw new Error("Unable to reach the server. Please check your connection.");
    }
  }

  function fail(response: Response, payload: unknown): never {
    const message =
      (payload as { message?: string } | null)?.message ?? `Request failed with status ${response.status}`;
    const error = new ApiError(message, response.status, payload);
    // An UNAUTHORIZED 401 means the stored token is no longer valid. Other 401s
    // (e.g. INVALID_CREDENTIALS on a password change) are ordinary form errors.
    if (error.status === 401 && error.code === "UNAUTHORIZED" && session.getToken()) {
      session.clear();
    }
    throw error;
  }

  async function parse<T>(response: Response): Promise<ApiResponse<T>> {
    const payload = (await readJson(response)) as ApiResponse<T> | null;
    if (!response.ok || !payload || payload.success === false) fail(response, payload);
    return payload as ApiResponse<T>;
  }

  async function request<T>(
    path: string,
    { method = "GET", body }: { method?: string; body?: unknown } = {},
  ): Promise<ApiResponse<T>> {
    const response = await send(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parse<T>(response);
  }

  async function requestForm<T>(path: string, form: FormData, method = "POST"): Promise<ApiResponse<T>> {
    return parse<T>(await send(path, { method, body: form }));
  }

  async function requestBlob(path: string): Promise<Blob> {
    const response = await send(path, {});
    if (!response.ok) fail(response, await readJson(response));
    return response.blob();
  }

  return { request, requestForm, requestBlob };
}

// Storefront (customer session) client.
export const { request, requestForm, requestBlob } = createHttpClient(customerSession);
