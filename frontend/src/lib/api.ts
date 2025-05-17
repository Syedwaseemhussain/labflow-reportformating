import axios from "axios";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ✅ Token interceptor with safe 401 handling
apiClient.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401 && window.location.pathname !== "/login") {
      console.warn("⛔ Unauthorized — clearing session.");
      localStorage.removeItem("labflow_token");
      // Avoid hard reload to prevent hydration loop
      window.location.replace("/login");
    }
    return Promise.reject(err);
  }
);
