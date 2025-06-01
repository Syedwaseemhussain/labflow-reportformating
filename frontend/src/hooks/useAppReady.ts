// src/hooks/useAppReady.ts
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";

export const useAppReady = () => {
  const { user, hydrated: authHydrated } = useAuth();
  const { settings, hydrated: settingsHydrated } = useLabFormat();

  //const ready = !user ? authHydrated : (authHydrated && settingsHydrated);
  const ready = authHydrated && settingsHydrated;

  const needsOnboarding =
    settingsHydrated &&
    user &&
    settings &&
    settings.settingsCompleted === false;

  return {
    ready,              // App is fully hydrated and ready
    user,               // Current user object
    settings,           // Lab settings
    needsOnboarding,    // Should we show onboarding instead of app?
  };
};
