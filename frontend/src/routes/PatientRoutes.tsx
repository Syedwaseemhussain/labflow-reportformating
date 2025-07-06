import { Routes, Route, Navigate } from "react-router-dom";
import PatientProfile from "@/pages/PatientProfile";
import PatientReports from "@/pages/PatientReports"; // optional
import { usePatientAuth } from "@/contexts/PatientAuthContext";

const PatientRoutes = () => {
  const { patient } = usePatientAuth();

  if (!patient) {
    return <Navigate to="/patient-login" replace />;
  }

  return (
    <Routes>
      <Route path="profile/:patientId" element={<PatientProfile />} />
      <Route path="reports" element={<PatientReports />} />
      {/* Add more routes as needed */}
      <Route path="*" element={<Navigate to="/patient/profile/" + patient?.patientId} replace />} />
    </Routes>
  );
};

export default PatientRoutes;
