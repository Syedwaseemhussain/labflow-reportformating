// AppRoutes.tsx - ULTRA SIMPLE WORKING VERSION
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
    const { user } = useAuth();
    const { patient } = usePatientAuth();
    const { ready } = useAppReady();

    if (!ready) {
        return <LoadingScreen />;
    }


    // 👤 PATIENT
    if (patient) {
        return (
            <Routes>
                <Route path="/patient/*" element={<PatientRoutes />} />
                <Route path="*" element={<Navigate to="/patient/profile" replace />} />
            </Routes>
        );
    }

    // 🔐 SUPERADMIN
    if (user && user.sessionType === "superadmin") {
        return (
            <Routes>
                <Route path="/labflow_admin/*" element={<SuperAdminRoutes />} />
                <Route path="*" element={<Navigate to="/labflow_admin/dashboard" replace />} />
            </Routes>
        );
    }

    // 🧪 LAB USER
    if (user) {
        return (
            <Routes>
                <Route path="/lab/*" element={<LabAppRoutes />} />
                <Route path="*" element={<Navigate to="/lab/dashboard" replace />} />
            </Routes>
        );
    }



    // 🌐 PUBLIC ONLY
    return (
        <Routes>
            <Route path="/*" element={<PublicRoutes />} />
        </Routes>
    );
}
