export class ApiError extends Error {
  status: number;
  code?: string;
  body?: unknown;

  constructor(message: string, status: number, code?: string, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

// Same-origin by default: the browser calls /api/v1 on the Next.js server, which
// proxies /api/* to the FastAPI backend (see next.config.mjs). This keeps the app
// working on phones and other devices on the network — there 127.0.0.1 would
// point at the phone itself. Set NEXT_PUBLIC_API_URL only to call a different,
// publicly reachable API origin directly.
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api/v1").replace(/\/+$/, "");

function buildRequestUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://127.0.0.1:3000";
  const url = new URL(API_BASE + path, origin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function apiFetch<T>(
  path: string,
  options?: {
    params?: Record<string, string | number | boolean | undefined>;
    signal?: AbortSignal;
  }
): Promise<T> {
  const requestUrl = buildRequestUrl(path, options?.params);
  let response: Response;
  try {
    response = await fetch(requestUrl, {
      headers: { Accept: "application/json" },
      signal: options?.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(
      "Network request failed. Check that the GenomeAtlas server is running and reachable from this device.",
      0
    );
  }
  if (!response.ok) {
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // ignore non-JSON error bodies
    }
    const detail = (body as { detail?: { code?: string; message?: string } } | null)?.detail;
    throw new ApiError(
      detail?.message || response.statusText || "Request failed",
      response.status,
      detail?.code,
      body
    );
  }
  return (await response.json()) as T;
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return "Unexpected error";
}
