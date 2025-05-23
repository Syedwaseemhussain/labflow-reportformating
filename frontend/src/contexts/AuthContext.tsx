import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { apiClient } from "@/lib/api";

interface User {
  _id: string;
  name: string;
  email: string;
  labId: string;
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
        const raw = res.data;

        let resolvedRole = raw.role;
        if (typeof raw.role === "string") {
          try {
            const roleRes = await apiClient.get(`/roles/${raw.role}`);
            resolvedRole = roleRes.data;
          } catch (err) {
            console.warn("⚠️ Failed to fetch role details", err);
          }
        }

        const normalizedUser: User = {
          _id: raw._id ?? "",
          name: raw.name ?? "Unnamed",
          email: raw.email ?? "unknown@example.com",
          labId: raw.lab ?? "",
          themePreference: raw.themePreference ?? "light",
          role:
            typeof resolvedRole === "object" && resolvedRole?.name
              ? resolvedRole
              : { name: "guest", permissions: [] },
        };

        setUser(normalizedUser);
        setToken(savedToken);
      } catch (err) {
        console.error("❌ Failed to fetch user", err);
        localStorage.removeItem("labflow_token");
        setUser(null);
        setToken(null);
      } finally {
        setHydrated(true);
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
    <AuthContext.Provider
      value={{
        user,
        token,
        hydrated,
        setUser,
        setToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
