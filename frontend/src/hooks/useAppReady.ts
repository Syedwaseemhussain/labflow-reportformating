import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";

export const useAppReady = () => {
  const { user, hydrated: authHydrated } = useAuth();
  const { settings, hydrated: settingsHydrated } = useLabFormat();

  const isLabUser = !!user && user.role?.name !== "superadmin";

  const needsOnboarding =
    isLabUser &&
    settingsHydrated &&
    settings &&
    settings.settingsCompleted === false;

  return {
    user,
    settings,
    needsOnboarding,
    authHydrated,
    settingsHydrated,
    isLabUser,
  };
};
