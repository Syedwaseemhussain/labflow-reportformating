// AuthContext.tsx (LAB AUTH ONLY)
import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { apiClient } from "@/lib/api";
import { normalizeUser } from "@/lib/normalizeUser";

interface User {
  _id: string;
  name: string;
  email: string;
  labId: string | null;
  role: { name: string; permissions: string[] };
  sessionType: "lab" | "superadmin";
  mobile?: string;
  jobTitle?: string;
  department?: string;
  themePreference?: "light" | "dark" | "system";
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  hydrated: boolean;
  token: string | null;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  hydrated: false,
  token: null,
  setUser: () => { },
  logout: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem("labflow_token");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const isPatientRoute =
      typeof window !== "undefined" &&
      (window.location.pathname.startsWith("/patient") ||
        window.location.pathname.startsWith("/patient-login"));

    if (isPatientRoute) {
      setLoading(false);
      setHydrated(true);
      return;
    }

    apiClient
      .get("/users/me")
      .then((res) => setUser(normalizeUser(res.data) as User))
      .catch(() => setUser(null))
      .finally(() => {
        setLoading(false);
        setHydrated(true);
      });
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch {
      // Best-effort logout
    } finally {
      setUser(null);
      setToken(null);
      try {
        localStorage.removeItem("labflow_token");
      } catch {
        // ignore storage errors
      }
    }
  }, []);
  
  return (
    <AuthContext.Provider value={{ user, loading, hydrated, token, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
