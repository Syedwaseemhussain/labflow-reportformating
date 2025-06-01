import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { apiClient } from "@/lib/api";
import {Navigate } from "react-router-dom";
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
    //const navigate = useNavigate();

  useEffect(() => {
    const savedToken = localStorage.getItem("labflow_token");
    const savedRefresh = localStorage.getItem("refresh_token");

    const hydrateWithToken = async (newToken: string) => {
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${newToken}`;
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
          mobile: raw.mobile ?? "",
          labId: typeof raw.lab === "object" ? raw.lab._id : raw.lab || "",
          themePreference: raw.themePreference ?? "light",
          role:
            typeof resolvedRole === "object" && resolvedRole?.name
              ? resolvedRole
              : { name: "guest", permissions: [] },
        };

        setUser(normalizedUser);
        setToken(newToken);
      } catch (err: any) {
        throw err;
      }
    };

    (async () => {
      if (!savedToken && !savedRefresh) {
        setUser(null);
        setToken(null);
        setHydrated(true);

        return;
      }

      if (savedToken) {
        try {
          await hydrateWithToken(savedToken);
          setHydrated(true);
          return;
        } catch (err: any) {
          if (err?.response?.status !== 401) {
            // Hard failure, don't try refresh
            console.warn("❌ Token invalid or server error:", err);
            localStorage.removeItem("labflow_token");
            setUser(null);
            setToken(null);
            setHydrated(true);
            return;
          }
          // Else try refresh below
        }
      }

      // Access token failed or not present, try refresh
      if (savedRefresh) {
        try {
          const res = await apiClient.post("/auth/refresh-token", {
            refreshToken: savedRefresh,
          });
          const { accessToken, refreshToken: newRefresh } = res.data;

          if (!accessToken) throw new Error("No access token returned");

          localStorage.setItem("labflow_token", accessToken);
          if (newRefresh) localStorage.setItem("refresh_token", newRefresh);

          await hydrateWithToken(accessToken);

        } catch (e) {
          // ✅ Refresh failed → logout and redirect
          console.warn("🔒 Refresh token failed, redirecting to login");
          localStorage.removeItem("labflow_token");
          localStorage.removeItem("refresh_token");
          setUser(null);
          setToken(null);
          setHydrated(true);
          logout();

           // <Navigate to="/login" replace />
         window.location.href = "/login"; // ✅ Auto-redirect
          return;
        }
      }

      setHydrated(true);
    })();
  }, []);


  // --- Use this for manual logout (always clear both tokens) ---
  const logout = () => {
    localStorage.removeItem("labflow_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
    setToken(null);
    setHydrated(true);
      window.location.href = "/login";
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
