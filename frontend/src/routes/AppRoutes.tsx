import { Routes, Route } from "react-router-dom";
import PublicRoutes from "./PublicRoutes";
import LabAppRoutes from "./LabAppRoutes";
import SuperAdminRoutes from "./SuperAdminRoutes";
import PatientRoutes from "./PatientRoutes";

export default function AppRoutes() {
  return (
    <Routes>

      {/* PATIENT PORTAL */}
      <Route
        path="/patient/*"
        element={<PatientRoutes />}
      />

      {/* LAB PORTAL */}
      <Route
        path="/lab/*"
        element={<LabAppRoutes />}
      />

      {/* SUPER ADMIN */}
      <Route
        path="/labflow_admin/*"
        element={<SuperAdminRoutes />}
      />

      {/* PUBLIC */}
      <Route path="/*" element={<PublicRoutes />} />

    </Routes>
  );
}
