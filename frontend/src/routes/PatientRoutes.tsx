// src/routes/PatientRoutes.tsx - FIXED
import PatientSelfProfile from "@/modules/patient-portal/pages/PatientSelfProfile";
import { usePatientAuth } from "@/contexts/PatientAuthContext";
import { Routes, Route, Navigate } from "react-router-dom";

const PatientRoutes = () => {
  const { patient } = usePatientAuth();
  if (!patient) return <Navigate to="/patient-login" replace />;

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/patient/profile" replace />} />
      <Route path="profile" element={<PatientSelfProfile />} />
      {/* <Route path="reports" element={<PatientReports />} /> */}
      <Route path="*" element={<Navigate to="/patient/profile" replace />} />
    </Routes>

  );
};

export default PatientRoutes;