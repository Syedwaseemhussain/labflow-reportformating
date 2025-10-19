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
  const { user, setUser, hydrated, logout } = useAuth();
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [isInitialized, setIsInitialized] = useState(false);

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

    // ✅ IMMEDIATELY save to localStorage
    localStorage.setItem("labflow_theme", value);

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
    }
  };

  useEffect(() => {
    // ✅ IMMEDIATE initialization - don't wait for hydration
    const savedTheme = localStorage.getItem("labflow_theme") as ThemePreference;
    const userTheme = user?.themePreference;

    let initialTheme: ThemePreference = "system";

    if (userTheme) {
      initialTheme = userTheme;
    } else if (savedTheme) {
      initialTheme = savedTheme;
    }

    setThemeState(initialTheme);
    applyTheme(initialTheme);
    setIsInitialized(true);
  }, []); // ✅ Empty dependency - run only once on mount

  useEffect(() => {
    // ✅ Sync with user theme preference when user changes
    if (user?.themePreference && user.themePreference !== theme) {
      setThemeState(user.themePreference);
      applyTheme(user.themePreference);
      localStorage.setItem("labflow_theme", user.themePreference);
    }
  }, [user?.themePreference]);

  // ✅ System theme change listener
  useEffect(() => {
    const systemWatcher = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (theme === "system") {
        applyTheme("system");
      }
    };

    systemWatcher.addEventListener("change", handleSystemChange);
    return () => systemWatcher.removeEventListener("change", handleSystemChange);
  }, [theme]);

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