import React, {
  createContext, useContext, useEffect, useState, ReactNode,
} from "react";
import { apiClient } from "@/lib/api";

interface User {
  _id: string;
  name: string;
  email: string;
  labId: string;
  role: { name: string; permissions: string[] };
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

const AuthContext = createContext<AuthContextType>({} as AuthContextType);
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const hydrateWithToken = async (accessToken: string): Promise<boolean> => {
    try {
      // No need to set header here—interceptor handles it
      const res = await apiClient.get("/users/me");
      const raw = res.data;
      const resolvedRole =
        typeof raw.role === "object" ? raw.role : { name: raw.role, permissions: [] };

      const normalized: User = {
        _id: raw._id,
        name: raw.name,
        email: raw.email,
        labId: typeof raw.lab === "object" ? raw.lab._id : raw.lab,
        themePreference: raw.themePreference ?? "light",
        role: resolvedRole,
      };

      setUser(normalized);
      setToken(accessToken);
      return true;
    } catch (err) {
      console.warn("hydrateWithToken failed", err);
      return false;
    }
  };

  useEffect(() => {
    (async () => {
      const savedAccess = localStorage.getItem("labflow_accessToken");
      const savedRefresh = localStorage.getItem("labflow_refreshToken");

      if (savedAccess) {
        const ok = await hydrateWithToken(savedAccess);
        if (ok) {
          setHydrated(true);
          return;
        }
        localStorage.removeItem("labflow_accessToken");
      }

      if (savedRefresh) {
        try {
          const { data } = await apiClient.post("/auth/refresh-token", {
            refreshToken: savedRefresh,
          });
          localStorage.setItem("labflow_accessToken", data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem("labflow_refreshToken", data.refreshToken);
          }
          const ok = await hydrateWithToken(data.accessToken);
          if (ok) {
            setHydrated(true);
            return;
          }
        } catch (e) {
          localStorage.removeItem("labflow_accessToken");
          localStorage.removeItem("labflow_refreshToken");
          setUser(null);
          setToken(null);
        }
      }

      setUser(null);
      setToken(null);
      setHydrated(true);
    })();
  }, []);

  const logout = () => {
    localStorage.removeItem("labflow_accessToken");
    localStorage.removeItem("labflow_refreshToken");
    setUser(null);
    setToken(null);
    setHydrated(true);
    window.location.replace("/login");
  };

  return (
    <AuthContext.Provider value={{ user, token, hydrated, setUser, setToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
