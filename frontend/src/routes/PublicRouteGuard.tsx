// import { ReactNode, useEffect } from "react";
// import { useAuth } from "@/contexts/AuthContext";
// import { usePatientAuth } from "@/contexts/PatientAuthContext";
// import { Navigate, useLocation } from "react-router-dom";

// interface Props {
//   children: ReactNode;
//   type: "lab" | "superadmin" | "patient";
// }

// export const PublicRouteGuard = ({ children, type }: Props) => {
//   const { user: labUser, hydrated: labHydrated } = useAuth();
//   const { patient, hydrated: patientHydrated } = usePatientAuth();
//   const location = useLocation();

//   // ✅ check if hydration done
//   const hydrated = type === "patient" ? patientHydrated : labHydrated;
//   if (!hydrated) return null; // ya LoadingScreen

//   // ✅ Redirect if already logged in
//   if (type === "patient" && patient) return <Navigate to="/patient/dashboard" replace />;
//   if (type !== "patient" && labUser) return <Navigate to="/lab/dashboard" replace />;

//   // ✅ Else render page
//   return <>{children}</>;
// };
