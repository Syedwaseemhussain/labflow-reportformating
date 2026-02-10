// PatientAuthContext.tsx
import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from "react";
import { patientApiClient } from "@/lib/patientApi";

interface PatientAuthContextValue {
  patient: any;
  loading: boolean;
  hydrated: boolean;
  login: (id: string, pin: string) => Promise<void>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const PatientAuthContext = createContext<PatientAuthContextValue>({
  patient: null,
  loading: false,
  hydrated: false,
  login: async () => {},
  logout: async () => {},
  checkSession: async () => {},
});

export const usePatientAuth = () => useContext(PatientAuthContext);

export const PatientAuthProvider = ({ children }: { children: ReactNode }) => {
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const setPatientToken = useCallback((token: string | null) => {
    if (token) {
      sessionStorage.setItem("patient_access_token", token);
      patientApiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      sessionStorage.removeItem("patient_access_token");
      delete patientApiClient.defaults.headers.common.Authorization;
    }
  }, []);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const cachedToken = sessionStorage.getItem("patient_access_token");
      if (cachedToken) {
        patientApiClient.defaults.headers.common.Authorization = `Bearer ${cachedToken}`;
      }
      const res = await patientApiClient.get("/patients/self");
      setPatient(res.data);
    } catch {
      setPatientToken(null);
      setPatient(null);
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  }, [setPatientToken]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (patientId: string, pin: string) => {
    setLoading(true);
    try {
      const loginRes = await patientApiClient.post("/patient-access/login-slip", { patientId, pin });
      const token = loginRes?.data?.token as string | undefined;
      if (token) {
        setPatientToken(token);
      }
      const selfRes = await patientApiClient.get("/patients/self");
      setPatient(selfRes.data);
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  };

  const logout = async () => {
    await patientApiClient.post("/patient-access/logout");
    setPatientToken(null);
    setPatient(null);
  };

  return (
    <PatientAuthContext.Provider value={{ patient, loading, hydrated, login, logout, checkSession }}>
      {children}
    </PatientAuthContext.Provider>
  );
};
