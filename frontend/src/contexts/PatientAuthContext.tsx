import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useMemo,
} from "react";
import { patientApiClient } from "@/lib/patientApi";

interface PatientInfo {
  patientId: string;
  name: string;
  token: string;
  refreshToken?: string;
}

interface PatientAuthContextType {
  patient: PatientInfo | null;
  hydrated: boolean;
  login: (patientId: string, pin: string) => Promise<PatientInfo>;
  logout: () => void;
}

const PatientAuthContext =
  createContext<PatientAuthContextType | undefined>(undefined);

export const usePatientAuth = (): PatientAuthContextType => {
  const ctx = useContext(PatientAuthContext);
  if (!ctx) {
    throw new Error("usePatientAuth must be used within PatientAuthProvider");
  }
  return ctx;
};

export const PatientAuthProvider = ({ children }: { children: ReactNode }) => {
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Restore from localStorage
  useEffect(() => {
    const info = localStorage.getItem("patientInfo");
    if (info) {
      try {
        const parsed: PatientInfo = JSON.parse(info);
        setPatient(parsed);
        patientApiClient.defaults.headers.common.Authorization =
          `Bearer ${parsed.token}`;
      } catch {
        localStorage.removeItem("patientInfo");
      }
    }
    setHydrated(true);
  }, []);

  const logout = useCallback(() => {
    setPatient(null);
    localStorage.removeItem("patientInfo");
    delete patientApiClient.defaults.headers.common.Authorization;
  }, []); // ✅ Empty deps = stable function

  // Listen for backend-driven session expiry
  useEffect(() => {
    const handleExpire = () => logout();
    window.addEventListener(
      "labflow:patient-session-expired",
      handleExpire
    );
    return () =>
      window.removeEventListener(
        "labflow:patient-session-expired",
        handleExpire
      );
  }, [logout]); // ✅ Safe because logout is stable

  const login = useCallback(
    async (patientId: string, pin: string): Promise<PatientInfo> => {
      const res = await patientApiClient.post(
        "/patient-access/login-slip",
        { patientId, pin }
      );

      const info: PatientInfo = {
        patientId: res.data.patientId,
        name: res.data.name,
        token: res.data.token,
        refreshToken: res.data.refreshToken,
      };

      localStorage.setItem("patientInfo", JSON.stringify(info));
      patientApiClient.defaults.headers.common.Authorization =
        `Bearer ${info.token}`;

      setPatient(info);
      return info;
    },
    []
  );

  const value = useMemo(
    () => ({ patient, hydrated, login, logout }),
    [patient, hydrated, login, logout]
  );

  return (
    <PatientAuthContext.Provider value={value}>
      {children}
    </PatientAuthContext.Provider>
  );
};