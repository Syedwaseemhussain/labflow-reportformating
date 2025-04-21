import axios from "axios";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

// ✅ Token interceptor (centralized)
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("labflow_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
