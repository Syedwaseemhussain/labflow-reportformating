// src/contexts/PatientAuthContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { patientApiClient } from '@/lib/patientApi';

interface PatientInfo {
  patientId: string;
  name: string;
  token: string;
  refreshToken?: string;
}

interface PatientAuthContextType {
  patient: PatientInfo | null;
  loading: boolean;
  login: (patientId: string, pin: string) => Promise<PatientInfo>; // ✅ Return patient info
  logout: () => void;
}

const PatientAuthContext = createContext<PatientAuthContextType | undefined>(undefined);

export const usePatientAuth = (): PatientAuthContextType => {
  const ctx = useContext(PatientAuthContext);
  if (!ctx) throw new Error('usePatientAuth must be used within PatientAuthProvider');
  return ctx;
};

export const PatientAuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ On mount, restore from localStorage
  useEffect(() => {
    const info = localStorage.getItem('patientInfo');
    if (info) {
      try {
        const parsed: PatientInfo = JSON.parse(info);
        setPatient(parsed);
      } catch {
        localStorage.removeItem('patientInfo');
      }
    }
    setLoading(false);
  }, []);

  // ✅ Listen for session expired events
  useEffect(() => {
    const handleExpire = () => {
      logout();
    };
    window.addEventListener('patientSessionExpired', handleExpire);
    return () => window.removeEventListener('patientSessionExpired', handleExpire);
  }, []);

  // ✅ Login function - NO navigation here!
  const login = async (patientId: string, pin: string): Promise<PatientInfo> => {
    try {
      const res = await patientApiClient.post('/patient-access/login-slip', {
        patientId,
        pin,
      });

      // ✅ Extract tokens from response
      const token: string = res.data.token;
      const refreshToken: string | undefined = res.data.refreshToken; // Optional

      // ✅ Create patient info object
      const info: PatientInfo = {
        patientId: res.data.patientId,
        name: res.data.name,
        token: token,
        refreshToken: refreshToken, // ✅ Store if available
      };

      // ✅ Persist in localStorage
      localStorage.setItem('patientInfo', JSON.stringify(info));

      // ✅ Update state
      setPatient(info);

      // ✅ Return patient info for component to handle navigation
      return info;

    } catch (err) {
      console.error('Patient login failed:', err);
      throw err; // Let component handle error
    }
  };

  // ✅ Logout - clear state only
  const logout = () => {
    setPatient(null);
    localStorage.removeItem('patientInfo');
    // ❌ NO navigation here - component will handle
  };

  return (
    <PatientAuthContext.Provider value={{ patient, login, logout, loading }}>
      {children}
    </PatientAuthContext.Provider>
  );
};


