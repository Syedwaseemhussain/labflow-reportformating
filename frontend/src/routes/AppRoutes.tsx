// AppRoutes.tsx - CORRECT USAGE
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePatientAuth } from "@/contexts/PatientAuthContext";
import LoadingScreen from "@/components/LoadingScreen";
import PublicRoutes from "./PublicRoutes";
import LabAppRoutes from "./LabAppRoutes";
import SuperAdminRoutes from "./SuperAdminRoutes";
import PatientRoutes from "./PatientRoutes";
import { useAppReady } from "@/hooks/useAppReady";

export default function AppRoutes() {
  const { user, hydrated: authHydrated } = useAuth();
  const { patient, hydrated: patientHydrated } = usePatientAuth();

  const pathname = window.location.pathname;

  // ✅ 1️⃣ PATIENT LOGIN & PATIENT PUBLIC ROUTES — ABSOLUTE PRIORITY
  if (pathname.startsWith("/patient")) {
    if (!patientHydrated) {
      return <LoadingScreen />;
    }

    if (patient) {
      return (
        <Routes>
          <Route path="/patient/*" element={<PatientRoutes />} />
          <Route path="*" element={<Navigate to="/patient/profile" replace />} />
        </Routes>
      );
    }

    // patient not logged in → allow patient-login
    return (
      <Routes>
        <Route path="/*" element={<PublicRoutes />} />
      </Routes>
    );
  }

  // ✅ 2️⃣ LAB FLOW — now lab auth applies
  if (!authHydrated) {
    return <LoadingScreen />;
  }

  if (user?.sessionType === "superadmin") {
    return (
      <Routes>
        <Route path="/labflow_admin/*" element={<SuperAdminRoutes />} />
        <Route path="*" element={<Navigate to="/labflow_admin/dashboard" replace />} />
      </Routes>
    );
  }

  if (user) {
    return (
      <Routes>
        <Route path="/lab/*" element={<LabAppRoutes />} />
        <Route path="*" element={<Navigate to="/lab/dashboard" replace />} />
      </Routes>
    );
  }

  // ✅ 3️⃣ PUBLIC LAB ROUTES
  return (
    <Routes>
      <Route path="/*" element={<PublicRoutes />} />
    </Routes>
  );
}

