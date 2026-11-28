import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { clearStoredAuthUser } from "@/lib/auth-storage";

type RetryConfig = InternalAxiosRequestConfig & { _authRetry?: boolean };

const Axios = axios.create({
  baseURL: process.env.NEXT_PUBLIC_SERVER_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshPromise: Promise<boolean> | null = null;
const skippedPaths = [
  "/auth/login",
  "/auth/register",
  "/auth/me",
  "/auth/refresh-token",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/wishlist",
];
const shouldSkip = (url?: string) => skippedPaths.some((path) => url?.includes(path));
const forceLogout = () => { clearStoredAuthUser(); if (typeof window !== "undefined" && window.location.pathname !== "/") window.location.assign("/"); };
const isProtectedRoute = () =>
  typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard");
const refreshSession = async () => {
  if (!refreshPromise) {
    refreshPromise = axios.post(`${process.env.NEXT_PUBLIC_SERVER_URL}/auth/refresh-token`, {}, { withCredentials: true }).then(() => true).catch(() => false).finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
};

Axios.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    if (status !== 401 || !config || config._authRetry || shouldSkip(config.url)) return Promise.reject(error);
    config._authRetry = true;
    const refreshed = await refreshSession();
    if (!refreshed) {
      // Guest/public pages must not be redirected because of optional auth calls.
      if (isProtectedRoute()) forceLogout();
      return Promise.reject(error);
    }
    return Axios(config);
  },
);

export default Axios;
