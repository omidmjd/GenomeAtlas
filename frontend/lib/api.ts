import { ApiError, errorMessage } from "./api-error";
import { staticApiFetch } from "./static-api";

export { ApiError, errorMessage };

// Same-origin by default: the browser calls /api/v1 on the Next.js server, which
// proxies /api/* to the FastAPI backend (see next.config.mjs). This keeps the app
// working on phones and other devices on the network — there 127.0.0.1 would
// point at the phone itself. Set NEXT_PUBLIC_API_URL only to call a different,
// publicly reachable API origin directly.
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "/api/v1").replace(/\/+$/, "");

// The GitHub Pages build has no FastAPI backend. When built with
// NEXT_PUBLIC_STATIC_API=1 the requests are answered from the bundled JSON
// snapshot in public/api-snapshot/ instead (see lib/static-api.ts).
export const STATIC_API_MODE = process.env.NEXT_PUBLIC_STATIC_API === "1";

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
  if (STATIC_API_MODE) {
    return (await staticApiFetch(path, options?.params, options?.signal)) as T;
  }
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
