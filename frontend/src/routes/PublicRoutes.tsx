// src/routes/PublicRoutes.tsx
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "@/pages/Login";
import PatientLogin from "@/pages/PatientLogin";
import VerifyEmail from "@/pages/VerifyEmail";
import ForgetPassword from "@/pages/ForgetPassword";
import Signup from "@/pages/Signup";

export default function PublicRoutes() {
    return (
        <Routes>
            <Route index element={<Navigate to="/login" replace />} />

            {/* Main login for lab users & superadmin */}
            <Route path="login" element={<Login />} />

            {/* Patient login */}
            <Route path="patient-login" element={<PatientLogin />} />

            {/* Auth related pages */}
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route path="forgot-password" element={<ForgetPassword />} />
            <Route path="signup" element={<Signup />} />

            <Route path="*" element={<Navigate to="/login" replace />} />

        </Routes>
    );
}
