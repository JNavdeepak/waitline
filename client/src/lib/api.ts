export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: Record<string, string[]>) {
    super(message);
  }
}

const REQUEST_TIMEOUT_MS = 30_000;
type ApiPayload = {
  data?: unknown;
  meta?: unknown;
  error?: { code?: string; message?: string; details?: Record<string, string[]> };
};

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (method !== "GET" && !navigator.onLine) throw new ApiError(0, "OFFLINE", "You’re offline. This action is unavailable until the connection returns.");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let res: Response, json: ApiPayload | null = null;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (res.status !== 204) json = await res.json().catch(() => null) as ApiPayload | null;
  } catch {
    if (controller.signal.aborted) throw new ApiError(0, "TIMEOUT", "The server is taking too long. Check the connection and try again.");
    throw new ApiError(0, "NETWORK", "Can’t reach the server. Check the connection and try again.");
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 204) return undefined as T;
  if (!res.ok) throw new ApiError(res.status, json?.error?.code ?? "ERROR", json?.error?.message ?? "Request failed", json?.error?.details);
  return (json?.data === undefined || json?.meta ? json : json.data) as T;
}

export const api = {
  get: <T,>(p: string) => request<T>("GET", p),
  post: <T,>(p: string, b?: unknown) => request<T>("POST", p, b ?? {}),
  del: (p: string) => request<void>("DELETE", p),
};
