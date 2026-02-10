// src/lib/patientApi.ts
import axios from "axios";

export const patientApiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  withCredentials: true, // ✅ VERY IMPORTANT (cookies)
});

// Simple response guard
patientApiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      // Patient session expired or invalid
      window.dispatchEvent(
        new Event("labflow:patient-session-expired")
      );
    }
    return Promise.reject(error);
  }
);
