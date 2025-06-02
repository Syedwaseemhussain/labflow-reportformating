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
           //const roleRes = await apiClient.get(`/roles/${raw.role}`);
           resolvedRole = roleRes.data;
         } catch (err) {
           console.warn("⚠️ Failed to fetch role details", err);
         }
       }
       const normalizedUser = {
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
       //console.log("hydrateWithToken: user SET, hydrated TRUE");
       return true;
     } catch (err: any) {
       console.warn("hydrateWithToken failed", err);
       return false;
     }
   };

   (async () => {
     // CASE 1: No tokens at all
     if (!savedToken && !savedRefresh) {
       setUser(null);
       setToken(null);
       setHydrated(true);
      // console.log("SET hydrated true: [NO TOKENS]");
       return;
     }

     // CASE 2: Access token exists
     if (savedToken) {
       const success = await hydrateWithToken(savedToken);
       if (success) {
         setHydrated(true);
        // console.log("SET hydrated true: [ACCESS TOKEN VALID]");
         return;
       }
       // No return: Will try refresh below
     }

     // CASE 3: Refresh token exists
     if (savedRefresh) {
       try {
         const res = await apiClient.post("/auth/refresh-token", {
           refreshToken: savedRefresh,
         });
         const { accessToken, refreshToken: newRefresh } = res.data;
         if (!accessToken) throw new Error("No access token returned");
         localStorage.setItem("labflow_token", accessToken);
         if (newRefresh) localStorage.setItem("refresh_token", newRefresh);
         const refreshed = await hydrateWithToken(accessToken);
         setHydrated(true);
         if (refreshed) {
           //console.log("EXIT: Refresh token worked, hydrated TRUE");
           return;
         } else {
           //console.log("EXIT: Refresh token failed, user fetch error");
           setUser(null);
           setToken(null);
           window.location.replace("/login");
                 return;
         }

       } catch (e) {
         localStorage.removeItem("labflow_token");
         localStorage.removeItem("refresh_token");
         setUser(null);
         setToken(null);
         setHydrated(true);
         //console.log("EXIT: Refresh token request failed, hydrated TRUE, user NULL");
         setTimeout(() => {
           window.location.replace("/login");
         }, 200);
         return;
       }
     }

     // CASE 4: Final fallback — hydrated true, no user, force login
     setUser(null);
     setToken(null);
     setHydrated(true);
    // console.log("EXIT: End of effect, hydrated TRUE, user NULL (fallback)");
     setTimeout(() => {
       window.location.replace("/login");
     }, 200);
   })();
 }, []);




  // --- Use this for manual logout (always clear both tokens) ---
  const logout = () => {
    localStorage.removeItem("labflow_token");
    localStorage.removeItem("refresh_token");
    setUser(null);
    setToken(null);
    setHydrated(true);
    console.log("LOGOUT: hydrated TRUE, user NULL");
    setTimeout(() => {
     window.location.replace("/login");
    }, 0);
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
