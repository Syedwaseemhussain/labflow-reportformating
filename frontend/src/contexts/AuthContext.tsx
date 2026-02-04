import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { apiClient } from "@/lib/api";
import { normalizeUser } from "@/lib/normalizeUser";

interface User {
  _id: string;
  name: string;
  email: string;
  labId: string | null;
  role: { name: string; permissions: string[] };
  sessionType: "lab" | "superadmin";
}

interface AuthContextType {
  user: User | null;
  hydrated: boolean;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  hydrated: false,
  setUser: () => { },
  logout: async () => { },
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await apiClient.get("/users/me");
        setUser(normalizeUser(res.data) as User);
      } catch {
        setUser(null);
      } finally {
        setHydrated(true);
      }
    };

    checkAuth();
  }, []);

  const logout = async () => {
    try {
      await apiClient.post("/auth/logout");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setUser(null);
      localStorage.removeItem("labflow_settings");
      localStorage.removeItem("labflow_branding_cache");
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider value={{ user, hydrated, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};