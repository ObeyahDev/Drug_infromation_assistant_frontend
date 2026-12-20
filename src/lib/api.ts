import type {
  DrugInput,
  ErrorCode,
  HealthData,
  Language,
  MissingDrugRequest,
  PageResult,
  PublicChat,
  PublicDrug,
  PublicMessage,
  PublicUser,
  RateLimitInfo,
  SendMessageResult,
  SessionData,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const API_PREFIX = `${API_BASE}/api/v1`;

/**
 * Access token lives STRICTLY in memory (never localStorage / sessionStorage)
 * to defend against XSS — matching the backend's dual-token security design.
 */
let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<SessionData | null> | null = null;
let onSessionExpired: (() => void) | null = null;

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerSessionExpiredHandler(cb: () => void) {
  onSessionExpired = cb;
}

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
    readonly details: unknown = null,
    readonly requestId: string | null = null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiResponse<T> {
  data: T;
  rateLimit: RateLimitInfo | null;
  requestId: string | null;
}

function parseRateLimitHeader(header: string | null): RateLimitInfo | null {
  if (!header) return null;
  // Format from express-rate-limit draft-7: limit=20, remaining=19, reset=60
  const limitMatch = header.match(/limit=(\d+)/i);
  const remMatch = header.match(/remaining=(\d+)/i);
  const resetMatch = header.match(/reset=(\d+)/i);
  if (!limitMatch || !remMatch) return null;
  return {
    limit: Number(limitMatch[1]),
    remaining: Number(remMatch[1]),
    reset: resetMatch ? Number(resetMatch[1]) : undefined,
  };
}

async function rawFetch<T>(
  path: string,
  options: RequestInit = {},
  includeAuth = true,
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (includeAuth && inMemoryAccessToken) {
    headers.set("Authorization", `Bearer ${inMemoryAccessToken}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_PREFIX}${path}`, {
      ...options,
      headers,
      credentials: "include", // sends httpOnly refresh_token cookie on /auth/*
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Cannot reach the backend API server. Make sure it is running on port 4000.",
      0,
    );
  }

  const requestId = res.headers.get("X-Request-Id");
  const rateLimit = parseRateLimitHeader(res.headers.get("RateLimit"));

  let body: {
    success?: boolean;
    data?: T;
    error?: { code?: ErrorCode; message?: string; details?: unknown };
  } | null = null;

  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok || body?.success === false) {
    const code = body?.error?.code ?? "INTERNAL_ERROR";
    const message = body?.error?.message ?? `Request failed (${res.status})`;
    throw new ApiError(code, message, res.status, body?.error?.details ?? null, requestId);
  }

  return {
    data: body?.data as T,
    rateLimit,
    requestId,
  };
}

/**
 * Deduplicated silent refresh using the httpOnly refresh cookie.
 * Prevents concurrent 401 responses from triggering refresh-token reuse detection!
 */
export async function refreshSession(): Promise<SessionData | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await rawFetch<SessionData>("/auth/refresh", { method: "POST" }, false);
      setAccessToken(res.data.accessToken);
      return res.data;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<ApiResponse<T>> {
  try {
    return await rawFetch<T>(path, options, true);
  } catch (err) {
    if (
      retryOn401 &&
      err instanceof ApiError &&
      err.status === 401 &&
      err.code === "UNAUTHORIZED"
    ) {
      const refreshed = await refreshSession();
      if (refreshed) {
        return rawFetch<T>(path, options, true);
      }
      onSessionExpired?.();
    }
    throw err;
  }
}

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const api = {
  health: () => rawFetch<HealthData>("/health", { method: "GET" }, false),

  auth: {
    register: (payload: {
      name: string;
      email: string;
      password: string;
      preferredLanguage?: Language;
    }) =>
      rawFetch<SessionData>(
        "/auth/register",
        { method: "POST", body: JSON.stringify(payload) },
        false,
      ),

    login: (payload: { email: string; password: string }) =>
      rawFetch<SessionData>(
        "/auth/login",
        { method: "POST", body: JSON.stringify(payload) },
        false,
      ),

    google: (idToken: string) =>
      rawFetch<SessionData>(
        "/auth/google",
        { method: "POST", body: JSON.stringify({ idToken }) },
        false,
      ),

    refresh: refreshSession,

    logout: () => rawFetch<null>("/auth/logout", { method: "POST" }, false),

    me: () => request<{ user: PublicUser }>("/auth/me", { method: "GET" }),
  },

  users: {
    updateMe: (payload: { name?: string; preferredLanguage?: Language }) =>
      request<{ user: PublicUser }>("/users/me", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  },

  chats: {
    list: (limit = 20, cursor?: string) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (cursor) params.set("cursor", cursor);
      return request<PageResult<PublicChat>>(`/chats?${params.toString()}`, {
        method: "GET",
      });
    },

    create: (title?: string) =>
      request<{ chat: PublicChat }>("/chats", {
        method: "POST",
        body: JSON.stringify(title ? { title } : {}),
      }),

    get: (chatId: string) =>
      request<{ chat: PublicChat }>(`/chats/${encodeURIComponent(chatId)}`, {
        method: "GET",
      }),

    rename: (chatId: string, title: string) =>
      request<{ chat: PublicChat }>(`/chats/${encodeURIComponent(chatId)}`, {
        method: "PATCH",
        body: JSON.stringify({ title }),
      }),

    remove: (chatId: string) =>
      request<null>(`/chats/${encodeURIComponent(chatId)}`, {
        method: "DELETE",
      }),
  },

  messages: {
    list: (chatId: string, limit = 30, cursor?: string) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (cursor) params.set("cursor", cursor);
      return request<PageResult<PublicMessage>>(
        `/chats/${encodeURIComponent(chatId)}/messages?${params.toString()}`,
        { method: "GET" },
      );
    },

    send: (chatId: string, content: string, language?: Language) =>
      request<SendMessageResult>(
        `/chats/${encodeURIComponent(chatId)}/messages`,
        {
          method: "POST",
          body: JSON.stringify({ content, ...(language ? { language } : {}) }),
        },
      ),
  },

  ocr: {
    extract: (payload: {
      imageBase64: string;
      mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/heic" | "image/heif";
      language?: Language;
    }) =>
      request<{ text: string; model: string }>("/ocr", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  tts: {
    speak: async (text: string, language?: Language): Promise<Blob> => {
      const headers = new Headers({ "Content-Type": "application/json" });
      if (inMemoryAccessToken) {
        headers.set("Authorization", `Bearer ${inMemoryAccessToken}`);
      }
      const res = await fetch(`${API_PREFIX}/tts`, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ text, ...(language ? { language } : {}) }),
      });
      if (!res.ok) {
        throw new ApiError("INTERNAL_ERROR", `TTS failed (${res.status})`, res.status);
      }
      return res.blob();
    },
  },

  adminDrugs: {
    list: (q?: string, limit = 50) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (q?.trim()) params.set("q", q.trim());
      return request<{ items: PublicDrug[] }>(`/admin/drugs?${params.toString()}`, {
        method: "GET",
      });
    },

    create: (payload: DrugInput) =>
      request<{ drug: PublicDrug }>("/admin/drugs", {
        method: "POST",
        body: JSON.stringify(payload),
      }),

    update: (drugId: string, payload: Partial<DrugInput>) =>
      request<{ drug: PublicDrug }>(`/admin/drugs/${encodeURIComponent(drugId)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),

    remove: (drugId: string) =>
      request<null>(`/admin/drugs/${encodeURIComponent(drugId)}`, {
        method: "DELETE",
      }),

    listRequests: () =>
      request<{ items: MissingDrugRequest[] }>("/admin/drugs/requests", {
        method: "GET",
      }),

    resolveRequest: (requestId: string) =>
      request<null>(
        `/admin/drugs/requests/${encodeURIComponent(requestId)}/resolve`,
        { method: "PATCH" },
      ),
  },
};
