// import React, { useEffect } from "react";
// import { Navigate } from "react-router-dom";
// import { usePatientAuth } from "@/contexts/PatientAuthContext";

// export const PatientProtectedRoute = ({
//     children,
// }: {
//     children: React.ReactNode;
// }) => {
//     const { patient, hydrated, checkSession } = usePatientAuth();

//     useEffect(() => {
//         checkSession();
//     }, [checkSession]);

//     if (!hydrated) return null; // ya loader

//     if (!patient) {
//         return <Navigate to="/patient-login" replace />;
//     }

//     return <>{children}</>;
// };
