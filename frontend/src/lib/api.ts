import axios from "axios";
import { toast } from "@/components/ui/use-toast";
import { getOrCreateDeviceId } from "./deviceId";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});


// 🔄 Refresh token handling
let isRefreshing = false;
let refreshSubscribers: (() => void)[] = [];

function onRefreshed() {
  refreshSubscribers.forEach((cb) => cb());
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: () => void) {
  refreshSubscribers.push(cb);
}

apiClient.interceptors.request.use(async (config) => {
  const deviceId = await getOrCreateDeviceId();
  config.headers["X-Device-Id"] = deviceId;

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }

  return config;
});


apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status = err.response?.status;
    const originalRequest = err.config as any;

    // Check if request was already cancelled due to redirect
    if (originalRequest.__redirected) {
      return Promise.reject(new Error("Request cancelled due to authentication failure"));
    }

    // Never try to refresh on login request
    if (originalRequest.url?.includes("/auth/login")) {
      return Promise.reject(err);
    }

    // ✅ FIX: Sab public pages jahan lab auth redirect NAHI karna
    // Pehle sirf "/login" tha — "/patient-login" miss ho raha tha
    // Isiliye patient /patient-login pe jaata tha aur /login pe redirect ho jaata tha
    const PUBLIC_PATHS = [
      "/login",
      "/patient-login",
      //"/patient",
      "/signup",
      "/forgot-password",
      "/verify-email",
    ];
    const isOnPublicPage = PUBLIC_PATHS.some((p) =>
      window.location.pathname.startsWith(p)
    );

    const isRefreshRequest = originalRequest.url?.includes("/auth/refresh-token");

    // 1. Handle refresh token failure
    if (isRefreshRequest && status === 401) {
      if (!isOnPublicPage) {
        window.location.replace("/login");
      }
      return Promise.reject(err);
    }

    // Determine request type for refresh policy
    const isLoginRequest = originalRequest.url?.includes("/auth/login");
    const isLogoutRequest = originalRequest.url?.includes("/auth/logout");

    // try refresh for most 401s on protected pages
    const shouldTryRefresh =
      status === 401 &&
      !originalRequest._retry &&
      !isOnPublicPage &&
      !isRefreshRequest &&
      !isLoginRequest &&
      !isLogoutRequest;

    // 2. Handle expired access token (auto-refresh via cookies)
    if (shouldTryRefresh) {
      originalRequest._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          await axios.post(
            `${import.meta.env.VITE_API_URL || API_BASE_URL}/auth/refresh-token`,
            {},
            { withCredentials: true }
          );

          isRefreshing = false;
          onRefreshed();
        } catch (refreshError) {
          isRefreshing = false;

          refreshSubscribers.forEach((cb) => cb(refreshError));
          refreshSubscribers = [];

          if (!isOnPublicPage) {
            window.location.replace("/login");
          }
          return Promise.reject(refreshError);
        }
      }

      return new Promise((resolve, reject) => {
        addRefreshSubscriber((error?: any) => {
          if (error) {
            reject(error);
          } else {
            resolve(apiClient(originalRequest));
          }
        });
      });
    }

    // 3. Handle other 401 errors
    if (status === 401 && !isOnPublicPage) {
      window.location.replace("/login");
      return Promise.reject(err);
    }

    // 4. Handle duplicate key errors
    if (
      err.response?.data?.code === 11000 ||
      (typeof err.response?.data?.message === "string" &&
        err.response.data.message.includes("E11000"))
    ) {
      toast({
        variant: "destructive",
        title: "Duplicate Entry",
        description: "Record already exists. Please refresh or try another value.",
      });
      return Promise.reject(err);
    }

    // 5. Show error toasts for other errors
    if (status && status >= 400 && status !== 401) {
      let message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Something went wrong";

      if (Array.isArray(message)) message = message.join(", ");
      if (typeof message === "object") message = JSON.stringify(message);

      toast({
        variant: "destructive",
        title: "Error",
        description: message,
      });
    }

    return Promise.reject(err);
  }
);
