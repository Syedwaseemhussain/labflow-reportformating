import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";

type ThemePreference = "light" | "dark" | "system";

interface ThemeContextProps {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextProps | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // Destructure hydrated state and logout for auth-driven operations
  const { user, setUser, hydrated, logout } = useAuth();
  const [theme, setThemeState] = useState<ThemePreference>("system");

  const applyTheme = (themePref: ThemePreference) => {
    const root = document.documentElement;
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    root.classList.remove("light", "dark");

    if (themePref === "dark") {
      root.classList.add("dark");
    } else if (themePref === "light") {
      root.classList.add("light");
    } else {
      root.classList.add(systemDark ? "dark" : "light");
    }
  };

  const setTheme = (value: ThemePreference) => {
    setThemeState(value);
    applyTheme(value);

    if (user) {
      // Update backend, auto-logout on 401
      apiClient
        .patch("/users/me", { themePreference: value })
        .catch((err) => {
          console.error("Failed to update theme on server:", err);
          if (err.response?.status === 401) logout();
        });

      // Update user context locally
      setUser({ ...user, themePreference: value });
    } else {
      // Persist for guests
      localStorage.setItem("themePreference", value);
    }
  };

  useEffect(() => {
    // Wait for auth context to hydrate before reading saved preferences
    if (!hydrated) return;

    const saved =
      user?.themePreference ||
      (localStorage.getItem("themePreference") as ThemePreference) ||
      "system";

    setThemeState(saved);
    applyTheme(saved);

    const systemWatcher = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (saved === "system") applyTheme("system");
    };

    systemWatcher.addEventListener("change", handleSystemChange);
    return () => systemWatcher.removeEventListener("change", handleSystemChange);
  }, [hydrated, user?.themePreference]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};
