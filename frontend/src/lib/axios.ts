import axios from "axios";

const rawBase = import.meta.env.VITE_API_URL || "/api";
/** Trim trailing slashes so `/api/` and `/api` resolve identically. */
const baseURL = rawBase.replace(/\/+$/, "") || "/api";

if (import.meta.env.DEV && /^https?:\/\//.test(baseURL) && !/\/api$/.test(baseURL)) {
  console.warn(
    `[SmartPark] VITE_API_URL is "${baseURL}" but does not end with "/api". ` +
      "Requests will likely return 'Endpoint not found'."
  );
}

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
});

const AUTH_FREE_PATHS = ["/auth/login", "/auth/refresh", "/auth/logout"];

const isAuthFreePath = (url?: string): boolean =>
  !!url && AUTH_FREE_PATHS.some((p) => url.includes(p));

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;

    if (!originalRequest || error.response?.status !== 401 || originalRequest._retry || isAuthFreePath(originalRequest.url)) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    try {
      await api.post("/auth/refresh");
      return api(originalRequest);
    } catch (refreshError) {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.assign("/login");
      }
      return Promise.reject(refreshError);
    }
  }
);

type ApiErrorShape = {
  response?: {
    status?: number;
    data?: unknown;
  };
  code?: string;
  message?: string;
};

const cleanText = (value: string): string => value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

/** Human-friendly message from a backend error envelope or transport failure. */
export function apiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  const err = error as ApiErrorShape | undefined;
  const data = err?.response?.data;
  const status = err?.response?.status;

  if (data && typeof data === "object") {
    const envelope = data as { error?: { message?: string; details?: Array<{ message?: string }> } };
    const message = envelope.error?.message;
    if (message) {
      // Prefer the first field-level detail when validation collapses messages.
      const detail = envelope.error?.details?.[0]?.message;
      if (message.toLowerCase() === "validation failed" && detail) return detail;
      return message;
    }
  }

  // Plain-text or HTML error bodies (rate limiters, proxies, serverless timeouts).
  if (typeof data === "string" && data.trim()) {
    const text = cleanText(data);
    if (text && !/<!doctype|<html/i.test(data) && text.length <= 180) return text;
  }

  if (err?.code === "ECONNABORTED") return "The request timed out. Check your connection and try again.";
  if (err?.message === "Network Error" || err?.code === "ERR_NETWORK") {
    return "Cannot reach the SmartPark API. Is the backend running?";
  }
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status === 502 || status === 503 || status === 504) {
    return "The SmartPark API is unavailable right now. Please try again shortly.";
  }
  if (status === 500) return "The server ran into a problem. Please try again.";

  return fallback;
}

export default api;
