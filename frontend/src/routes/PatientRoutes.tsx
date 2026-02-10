// src/routes/PatientRoutes.tsx
import { Routes, Route, Navigate } from "react-router-dom";
import PatientSelfProfile from "@/modules/patient-portal/pages/PatientSelfProfile";
import PatientReportView from "@/modules/patient-portal/pages/PatientReportView";

const PatientRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/patient/profile" replace />} />
      <Route path="profile" element={<PatientSelfProfile />} />
      <Route path="report/:id" element={<PatientReportView />} />
      {/* <Route path="reports" element={<PatientReports />} /> */}
      <Route path="*" element={<Navigate to="/patient/profile" replace />} />
    </Routes>
  );
};

export default PatientRoutes;
