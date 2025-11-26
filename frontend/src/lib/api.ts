import axios from "axios";
import { toast } from "@/components/ui/use-toast";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
/**
 * 🧠 Helper: Get user role from local storage
 * Used to detect if logged-in user is admin
 */
function getUserRole() {
  try {
    const user = JSON.parse(localStorage.getItem("user")!);
    return user?.role?.name ?? null;
  } catch {
    return null;
  }
}
// ✅ Token handling
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("labflow_accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 🔄 Refresh token handling
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status = err.response?.status;
    const originalRequest = err.config;
    const refreshToken = localStorage.getItem("refresh_token");
    const isOnLoginPage = window.location.pathname === "/login";
    const isRefreshRequest = originalRequest.url?.includes("/auth/refresh-token");

    // 1. Handle refresh token failure
    if (isRefreshRequest && status === 401) {
      localStorage.removeItem("labflow_accessToken");
      localStorage.removeItem("refresh_token");
      if (!isOnLoginPage) {
        window.location.replace("/login");
      }
      return Promise.reject(err);
    }

    // 2. Handle expired access token
    if (
      status === 401 && !originalRequest._retry && refreshToken && !isOnLoginPage
    ) {
      originalRequest._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const isAdmin = getUserRole() === "superadmin";
          const endpoint = isAdmin
            ? "/auth/admin/refresh-token"
            : "/auth/refresh-token";

          const { data } = await axios.post(
            `${import.meta.env.VITE_API_URL || API_BASE_URL}${endpoint}`,
            { refreshToken }
          );

          localStorage.setItem("labflow_accessToken", data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem("refresh_token", data.refreshToken);
          }

          apiClient.defaults.headers.common["Authorization"] = `Bearer ${data.accessToken}`;
          isRefreshing = false;
          onRefreshed(data.accessToken);
        } catch (refreshError) {
          isRefreshing = false;
          localStorage.removeItem("labflow_accessToken");
          localStorage.removeItem("refresh_token");
          if (!isOnLoginPage) {
            window.location.replace("/login");
          }
          return Promise.reject(refreshError);
        }
      }

      return new Promise((resolve) => {
        addRefreshSubscriber((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(apiClient(originalRequest));
        });
      });
    }

    // 3. Handle other 401 errors
    if (status === 401 && !refreshToken && !isOnLoginPage) {
      localStorage.removeItem("labflow_accessToken");
      localStorage.removeItem("refresh_token");
      window.location.replace("/login");
      return Promise.reject(err);
    }

    if (
      err.response?.data?.code === 11000 ||
      (typeof err.response?.data?.message === "string" && err.response.data.message.includes("E11000"))
    ) {
      toast({
        variant: "destructive",
        title: "Duplicate Entry",
        description: "Record already exists. Please refresh or try another value.",
      });
      return Promise.reject(err);
    }

    // 4. Show error toasts for non-401 errors
    if (status && status >= 400 && status !== 401) {
      let message = err.response?.data?.message ||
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