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
  const { user, setUser } = useAuth();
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
      // ✅ Update backend
      apiClient.patch("/users/me", { themePreference: value }).catch((err) => {
        console.error("Failed to update theme on server:", err);
      });

      // ✅ Update user context
      setUser({ ...user, themePreference: value });
    } else {
      // ✅ For guests, persist to localStorage
      localStorage.setItem("themePreference", value);
    }
  };

  useEffect(() => {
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
  }, [user?.themePreference]);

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
