import { apiBaseUrl } from "@/lib/config";

/** RFC 9457 problem details, as returned by the Spring Boot backend. */
export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  code?: string;
  errors?: { field: string; message: string }[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly fieldErrors: { field: string; message: string }[];

  constructor(problem: ProblemDetails) {
    super(problem.detail ?? problem.title);
    this.name = "ApiError";
    this.status = problem.status;
    this.code = problem.code;
    this.fieldErrors = problem.errors ?? [];
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query): string {
  const base = apiBaseUrl();
  const qs = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
    }
  }
  const s = qs.toString();
  return `${base}/${path.replace(/^\//, "")}${s ? `?${s}` : ""}`;
}

// One in-flight refresh shared by every request that hit a 401 at the same time.
let refreshing: Promise<boolean> | null = null;
function refreshSession(): Promise<boolean> {
  refreshing ??= fetch(buildUrl("/auth/refresh"), { method: "POST", credentials: "same-origin" })
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      setTimeout(() => (refreshing = null), 0);
    });
  return refreshing;
}

async function toError(res: Response): Promise<ApiError> {
  let problem: ProblemDetails = { title: res.statusText || "Request failed", status: res.status };
  try {
    problem = { ...problem, ...((await res.json()) as Partial<ProblemDetails>) };
  } catch {
    /* non-JSON error body */
  }
  if (res.status >= 500) problem.detail = "Something went wrong on our side. Please try again.";
  return new ApiError(problem);
}

export interface ApiFetchInit extends RequestInit {
  query?: Query;
  /** Server-side: forward the incoming request's cookies. */
  cookieHeader?: string;
  /** Don't attempt a token refresh on 401 (auth endpoints themselves). */
  noRefresh?: boolean;
}

/**
 * Thin fetch wrapper. Auth uses httpOnly cookies set by the backend, so tokens never touch JavaScript.
 * In the browser, a 401 triggers one silent refresh and a retry.
 */
export async function apiFetch<T>(path: string, init: ApiFetchInit = {}): Promise<T> {
  const { query, headers, cookieHeader, noRefresh, ...rest } = init;
  const doFetch = () =>
    fetch(buildUrl(path, query), {
      credentials: "same-origin",
      cache: "no-store",
      ...rest,
      headers: {
        Accept: "application/json",
        ...(rest.body && !(rest.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        ...headers,
      },
    });

  let res: Response;
  try {
    res = await doFetch();
  } catch {
    throw new ApiError({ title: "Network error", status: 0, code: "NETWORK", detail: "Can't reach MeetNear. Check your connection and try again." });
  }

  if (res.status === 401 && !noRefresh && typeof window !== "undefined" && (await refreshSession())) {
    res = await doFetch();
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 204 || res.status === 202) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
