import axios from "axios";
import { toast } from "@/components/ui/use-toast";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
// ✅ Attach Authorization token to every request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("labflow_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let refreshSubscribers = [];

function onRefreshed(token) {
  refreshSubscribers.forEach(cb => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb) {
  refreshSubscribers.push(cb);
}

apiClient.interceptors.response.use(
  res => res,
  async err => {
    const status = err.response?.status;
    const originalRequest = err.config;
    const refreshToken = localStorage.getItem("refresh_token");
    const isOnLoginPage = window.location.pathname === "/login";

    // Check if refresh_token is available and not already trying
    if (
      status === 401 &&
      !originalRequest._retry && // prevent infinite loop
      refreshToken && !isOnLoginPage
    ) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const { data } = await apiClient.post("/auth/refresh-token", {
            refreshToken,
          });
          localStorage.setItem("labflow_token", data.accessToken);
          localStorage.setItem("refresh_token", data.refreshToken || localStorage.getItem("refresh_token")); // support rotation
          isRefreshing = false;
          onRefreshed(data.accessToken);
        } catch (e) {
          isRefreshing = false;
          localStorage.removeItem("labflow_token");
          localStorage.removeItem("refresh_token");
          window.location.replace("/login");
          return Promise.reject(err);
        }
      }
      return new Promise((resolve, reject) => {
              addRefreshSubscriber(token => {
                originalRequest.headers["Authorization"] = "Bearer " + token;
                originalRequest._retry = true;
                resolve(apiClient(originalRequest));
              });
            });
          }

          // 2. If 401 but NO refresh token, force logout and redirect
          if (
            status === 401 &&
            !refreshToken && // no refresh token
            !isOnLoginPage
          ) {
            localStorage.removeItem("labflow_token");
            localStorage.removeItem("refresh_token");
            window.location.replace("/login");
            return Promise.reject(err);
          }

          // 3. Generic error toast (hardened for all types)
          let message =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            "Something went wrong";
          if (Array.isArray(message)) message = message.join(", ");
          if (typeof message === "object") message = JSON.stringify(message);

          toast({
            variant: "destructive",
            title: "Error",
            description: message,
          });

          return Promise.reject(err);
        }
      );