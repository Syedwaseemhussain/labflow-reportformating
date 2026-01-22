// src/context/PatientAuthContext.tsx
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { patientApiClient } from '@/lib/patientApi';
import { useNavigate } from 'react-router-dom';

interface PatientInfo {
  patientId: string;
  name: string;
  token: string;
  refreshToken?: string;
}

interface PatientAuthContextType {
  patient: PatientInfo | null;
  loading: boolean;
  login: (patientId: string, pin: string) => Promise<void>;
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

  const navigate = useNavigate();

  // On mount, restore from localStorage
  useEffect(() => {
    const info = localStorage.getItem('patientInfo');
    if (info) {
      try {
        const parsed: PatientInfo = JSON.parse(info);
        setPatient(parsed);
      } catch {
        localStorage.removeItem('patientInfo');
      }
    } setLoading(false);
  }, []);

  // Listen for session‐expired events from patientApiClient
  useEffect(() => {
    const handleExpire = () => {
      logout();
      navigate('/patient-login'); // ✅ FIX: Use correct public login route
    };
    window.addEventListener('patientSessionExpired', handleExpire);
    return () => window.removeEventListener('patientSessionExpired', handleExpire);
  }, [navigate]);

  const login = async (patientId: string, pin: string) => {
    try {
      const res = await patientApiClient.post('/patient-access/login-slip', {
        patientId,
        pin,
      });

      const token: string = res.data.token;
      const refreshToken: string = res.data.refreshToken;

      const info: PatientInfo = {
        patientId: res.data.patientId,
        name: res.data.name,
        token: token,
      };

      // persist in localStorage
      localStorage.setItem('patientInfo', JSON.stringify(info));

      setPatient(info);
      navigate('/patient/profile'); // ✅ This is correct if your nested profile route is /patient/profile
    } catch (err) {
      console.error('Patient login failed', err);
      throw err;
    }
  };

  const logout = () => {
    setPatient(null);
    localStorage.removeItem('patientInfo');
    navigate('/patient-login'); // ✅ FIX: Use correct public login route
  };

  return (
    <PatientAuthContext.Provider value={{ patient, login, logout, loading  }}>
      {children}
    </PatientAuthContext.Provider>
  );
};
