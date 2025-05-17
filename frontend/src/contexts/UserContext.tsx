import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { apiClient } from "@/lib/api";

type UserRole = string;

interface User {
  email: string;
  role: UserRole;
  name: string;
}

interface UserContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  isLoading: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("labflow_token");

    if (token) {
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      apiClient.get("/users/me")
        .then((res) => {
          const fullUser = res.data;
          const normalizedUser = {
            ...fullUser,
            role: typeof fullUser.role === "object" ? fullUser.role.name : fullUser.role,
          };
          setUser(normalizedUser);
        })
        .catch((err) => {
          console.error("❌ Failed to fetch user", err);
          localStorage.removeItem("labflow_token");
          setUser(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const logout = () => {
    localStorage.removeItem("labflow_token");
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ user, setUser, logout, isLoading }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within a UserProvider");
  return ctx;
}
