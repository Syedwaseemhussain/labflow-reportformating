// src/lib/patientApi.ts
import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from 'axios';

// Helpers to read/write tokens
const getAccessToken = (): string | null =>
  localStorage.getItem('patientToken');
const getRefreshToken = (): string | null =>
  localStorage.getItem('patientRefreshToken');
const setAccessToken = (token: string) =>
  localStorage.setItem('patientToken', token);
const clearTokens = () => {
  localStorage.removeItem('patientToken');
  localStorage.removeItem('patientRefreshToken');
};
 const API_BASE_URL = "http://localhost:3000";
// ✅ Correct Vite style base URL
export const patientApiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
});

// Attach access token to every request
patientApiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

// ---- Refresh logic ----
let isRefreshing = false;
let retryQueue: ((token: string) => void)[] = [];

function onRefreshed(token: string) {
  retryQueue.forEach(cb => cb(token));
  retryQueue = [];
}

function addRetryCallback(cb: (token: string) => void) {
  retryQueue.push(cb);
}

// Response interceptor: handle 401
patientApiClient.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const originalReq = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !originalReq._retry) {
      originalReq._retry = true;
      const refreshToken = getRefreshToken();

      if (refreshToken) {
        if (!isRefreshing) {
          isRefreshing = true;
          try {
            const { data } = await axios.post(
              `${import.meta.env.VITE_API_URL}/patient-access/refresh`,
              { refreshToken },
            );
            setAccessToken(data.access_token);
            onRefreshed(data.access_token);
          } catch {
            clearTokens();
            // Notify your auth context to logout & navigate
            window.dispatchEvent(new Event('patientSessionExpired'));
            return Promise.reject(error);
          } finally {
            isRefreshing = false;
          }
        }

        // Queue up the retry until the token is refreshed
        return new Promise((resolve, reject) => {
          addRetryCallback((token: string) => {
            if (originalReq.headers) {
              originalReq.headers['Authorization'] = `Bearer ${token}`;
            }
            resolve(patientApiClient(originalReq));
          });
        });
      }

      // No refresh token: force logout
      clearTokens();
      window.dispatchEvent(new Event('patientSessionExpired'));
    }

    // Other errors: bubble up so UI can show toast or inline error
    return Promise.reject(error);
  },
);
