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

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await patientApiClient.get("/patients/self");
      setPatient(res.data);
    } catch {
      setPatient(null);
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (patientId: string, pin: string) => {
    setLoading(true);
    try {
      await patientApiClient.post("/patient-access/login-slip", { patientId, pin });
      const res = await patientApiClient.get("/patients/self");
      setPatient(res.data);
    } finally {
      setLoading(false);
      setHydrated(true);
    }
  };

  const logout = async () => {
    await patientApiClient.post("/patient-access/logout");
    setPatient(null);
  };

  return (
    <PatientAuthContext.Provider value={{ patient, loading, hydrated, login, logout, checkSession }}>
      {children}
    </PatientAuthContext.Provider>
  );
};
