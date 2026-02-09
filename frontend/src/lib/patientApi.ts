import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

/* =======================
   Token helpers
======================= */

const getPatientInfo = () => {
  const raw = localStorage.getItem("patientInfo");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const getAccessToken = () => getPatientInfo()?.token ?? null;
const getRefreshToken = () => getPatientInfo()?.refreshToken ?? null;

const setAccessToken = (token: string) => {
  const info = getPatientInfo();
  if (!info) return;
  localStorage.setItem("patientInfo", JSON.stringify({ ...info, token }));
};

const setRefreshToken = (refreshToken: string) => {
  const info = getPatientInfo();
  if (!info) return;
  localStorage.setItem(
    "patientInfo",
    JSON.stringify({ ...info, refreshToken })
  );
};

const clearTokens = () => {
  localStorage.removeItem("patientInfo");
};

/* =======================
   Axios instance
======================= */

export const patientApiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
});

/* =======================
   REQUEST interceptor
======================= */

patientApiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  }
);

/* =======================
   REFRESH LOGIC
======================= */

let isRefreshing = false;
let retryQueue: ((token: string) => void)[] = [];

const onRefreshed = (token: string) => {
  retryQueue.forEach(cb => cb(token));
  retryQueue = [];
};

const addRetryCallback = (cb: (token: string) => void) => {
  retryQueue.push(cb);
};

/* =======================
   RESPONSE interceptor
======================= */

patientApiClient.interceptors.response.use(
  res => res,
  async (error: AxiosError) => {
    const originalReq = error.config as AxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || originalReq._retry) {
      return Promise.reject(error);
    }

    originalReq._retry = true;
    const refreshToken = getRefreshToken();

    if (!refreshToken) {
      clearTokens();
      window.dispatchEvent(
        new Event("labflow:patient-session-expired")
      );
      return Promise.reject(error);
    }

    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL}/patient-access/refresh`,
          { refreshToken }
        );

        const newToken = data.token || data.access_token;
        const newRefresh = data.refreshToken || data.refresh_token;

        setAccessToken(newToken);
        if (newRefresh) setRefreshToken(newRefresh);

        patientApiClient.defaults.headers.common.Authorization =
          `Bearer ${newToken}`;

        onRefreshed(newToken);
      } catch {
        clearTokens();
        window.dispatchEvent(
          new Event("labflow:patient-session-expired")
        );
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return new Promise(resolve => {
      addRetryCallback((token: string) => {
        originalReq.headers = {
          ...originalReq.headers,
          Authorization: `Bearer ${token}`,
        };
        resolve(patientApiClient(originalReq));
      });
    });
  }
);

/* =======================
   Helper
======================= */

export const getPatientToken = () => getAccessToken();
