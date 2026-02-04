// src/App.tsx - SIMPLIFIED
import './styles/urdu-fonts.css';
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuthProvider } from "@/contexts/AuthContext";
import { PatientAuthProvider } from "@/contexts/PatientAuthContext";
import { PWAInstallPrompt } from './components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from "./components/pwa/OfflineIndicator";

import AppRoutes from "@/routes/AppRoutes";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {/* <AuthProvider> */}
          {/* <PatientAuthProvider> */}
            <Toaster />
            <OfflineIndicator />
            <PWAInstallPrompt />
            <AppRoutes />
          {/* </PatientAuthProvider> */}
        {/* </AuthProvider> */}
      </TooltipProvider>
    </QueryClientProvider>
  );
}