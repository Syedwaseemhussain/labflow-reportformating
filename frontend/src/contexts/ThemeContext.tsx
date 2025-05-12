// src/contexts/ThemeContext.tsx
import { createContext, useContext, useEffect, useState } from "react";

type ThemePreference = "light" | "dark" | "system";

interface ThemeContextProps {
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextProps | null>(null);

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<ThemePreference>("system");

  const setTheme = (value: ThemePreference) => {
    setThemeState(value);
    localStorage.setItem("themePreference", value);
  };

 const applyTheme = (themePref: ThemePreference) => {
   const root = document.documentElement;
   const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

   root.classList.remove("light", "dark"); // Remove both before applying new

   if (themePref === "dark") {
     root.classList.add("dark");
   } else if (themePref === "light") {
     root.classList.add("light");
   } else {
     root.classList.add(systemDark ? "dark" : "light");
   }
 };


  useEffect(() => {
    const saved = (localStorage.getItem("themePreference") as ThemePreference) || "system";
    setThemeState(saved);
    applyTheme(saved);

    const systemWatcher = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      if (saved === "system") applyTheme("system");
    };
    systemWatcher.addEventListener("change", handleSystemChange);
    return () => systemWatcher.removeEventListener("change", handleSystemChange);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext)!;
