// src/modules/patient-portal/context/PatientAuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import { publicApiClient } from '@/lib/publicApi';
import { useNavigate } from 'react-router-dom';

interface PatientInfo {
  token: string;
  patientId: string;
  name: string;
}

interface PatientAuthContextType {
  patient: PatientInfo | null;
  login: (patientId: string, pin: string) => Promise<void>;
  logout: () => void;
}

const PatientAuthContext = createContext<PatientAuthContextType | undefined>(undefined);

export const usePatientAuth = () => {
  const context = useContext(PatientAuthContext);
  if (!context) throw new Error('usePatientAuth must be used within PatientAuthProvider');
  return context;
};

export const PatientAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem('patient');
    if (stored) setPatient(JSON.parse(stored));
  }, []);

  const login = async (patientId: string, pin: string) => {
    const res = await publicApiClient.post('/patient-access/login-slip', { patientId, pin });
    const patientData = {
      token: res.data.token,
      patientId: res.data.patientId,
      name: res.data.name,
    };
    setPatient(patientData);
    localStorage.setItem('patient', JSON.stringify(patientData));
    navigate(`/patient-portal/profile`);
  };

  const logout = () => {
    setPatient(null);
    localStorage.removeItem('patient');
    navigate('/patient-login');
  };

  return (
    <PatientAuthContext.Provider value={{ patient, login, logout }}>
      {children}
    </PatientAuthContext.Provider>
  );
};
