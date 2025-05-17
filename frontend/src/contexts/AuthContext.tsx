// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { apiClient } from "@/lib/api";

type UserRole = "receptionist" | "technician" | "manager" | "owner" | "guest";

interface User {
  _id: string;
  name: string;
  email: string;
  role: {
    name: string;
    permissions: string[];
  };
  themePreference?: "light" | "dark" | "system";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  hydrated: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  hydrated: false,
  setUser: () => {},
  setToken: () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("labflow_token");

    if (!savedToken) {
      setHydrated(true);
      return;
    }

    apiClient.defaults.headers.common["Authorization"] = `Bearer ${savedToken}`;

    const hydrateUser = async () => {
      try {
        const res = await apiClient.get("/users/me");
        setUser(res.data);
        setToken(savedToken);
      } catch (err) {
        console.error("❌ Failed to fetch user", err);
        localStorage.removeItem("labflow_token");
        setUser(null);
        setToken(null);
      } finally {
        setHydrated(true); // ✅ ensures UI can load even if user fetch fails
      }
    };

    hydrateUser();
  }, []);

  const logout = () => {
    localStorage.removeItem("labflow_token");
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, hydrated, setUser, setToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
