// src/contexts/DummySuperAdminAuthContext.tsx
import React, { createContext, useContext } from "react";

interface SuperAdminUser {
  _id: string;
  name: string;
  email: string;
  role: { name: string; permissions: string[] };
  themePreference?: "light" | "dark" | "system";
  // extra superadmin fields (if needed)
}

interface SuperAdminAuthContextType {
  user: SuperAdminUser | null;
  token: string | null;
  hydrated: boolean;
  setUser: (user: SuperAdminUser | null) => void;
  setToken: (token: string | null) => void;
  logout: () => void;
}

// Dummy SuperAdmin user
const dummySuperAdmin: SuperAdminUser = {
  _id: "superadmin-1",
  name: "Design SuperAdmin",
  email: "superadmin@dummy.com",
  themePreference: "light",
  role: {
    name: "superadmin",
    permissions: ["super_admin_access"], // add more as needed
  },
};

const DummySuperAdminAuthContext = createContext<SuperAdminAuthContextType>({
  user: dummySuperAdmin,
  token: "dummy-token",
  hydrated: true,
  setUser: () => {},
  setToken: () => {},
  logout: () => {},
});

export const useSuperAdminAuth = () => useContext(DummySuperAdminAuthContext);

export const SuperAdminAuthProvider = ({ children }: { children: React.ReactNode }) => (
  <DummySuperAdminAuthContext.Provider
    value={{
      user: dummySuperAdmin,
      token: "dummy-token",
      hydrated: true,
      setUser: () => {},
      setToken: () => {},
      logout: () => {},
    }}
  >
    {children}
  </DummySuperAdminAuthContext.Provider>
);
