/**
 * 🔐 Permission-based routing (ProtectedRoute)
 * Single Router pattern: Router only in index.tsx
 */
import './styles/urdu-fonts.css';
import { Buffer } from "buffer";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// ⛔ BrowserRouter hata diya — router sirf index.tsx me hoga
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "./components/layout/DashboardLayout";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import { useAppReady } from "@/hooks/useAppReady";
import LoadingScreen from "@/components/LoadingScreen";
import Dashboard from "./pages/Dashboard";

import TestsDisplay from "@labs/pages/TestsDisplay";
import Reports from "@labs/pages/Reports";
import Patients from "@patients/pages/Patients";
import PatientRegistration from "@patients/pages/PatientRegistration";
import PatientProfile from "@patients/pages/PatientProfile";
import SampleCollection from "@sample-collection/Pages/SampleCollection";
import Appointments from "./pages/Appointments";
import Finance from "@finances/pages/Finance";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
// import Unauthorized from "./pages/Unauthorized";

import UserManagement from "@usermanagement/pages/Usermanagement";
import AddUserScreen from "./pages/AddUserScreen";
import TestCreation from "@labs/pages/TestCreation";
import HealthPackagesPage from './modules/labs/pages/HealthPackagesPage';
import LabTemplatesPage from './modules/labs/components/lab-templates/LabTemplatesPage';
import Inventory from "@inventory/pages/Inventory";
import DoctorReferrals from "@doctor-referrals/pages/DoctorReferrals";
import GenerateReport from "@labs/pages/TestResults/GenerateReport";
import ViewPatientResult from "@labs/pages/TestResults/ViewPatientResult";
import StartProcessing from "@labs/pages/TestResults/StartProcessing";
import WriteReportPage from "@labs/pages/TestResults/WriteReportPage";
import Profile from "./pages/Profile";
import VerifyEmail from "./pages/VerifyEmail";
import ForgetPassword from "@/pages/ForgetPassword";
//import RolesTab from "@usermanagement/pages/RolesTab";
import RolesTab from './modules/usermanagement/pages/RolesTab';

// Clinic
import DoctorDashboard from "@clinic/pages/DoctorDashboard";
import OPDVisitPage from "@clinic/pages/OPDVisitPage";

// SuperAdmin
import SuperAdminDashboard from "@superadmin/pages/SuperAdminDashboard";
import SuperAdminBilling from "@superadmin/pages/SuperAdminBilling";
import SuperAdminLabManagement from "@superadmin/pages/SuperAdminLabManagement";
import SuperAdminUserManagement from "@superadmin/pages/SuperAdminUserManagement";
import SuperAdminReferralManagement from "@superadmin/pages/SuperAdminReferralManagement";
import SuperAdminSupport from "@superadmin/pages/SuperAdminSupport";
import SuperAdminSettings from "@superadmin/pages/SuperAdminSettings";
import { SuperAdminAuthProvider } from "@/contexts/DummySuperAdminAuthContext";
import LabflowTestsTemplatesPage from './labflow-admin/labflow-tests& templates/pages/LabflowTestsTemplatesPage';

// Patient Portal
import PatientLogin from "@/pages/PatientLogin";
import { PatientAuthProvider } from "@/contexts/PatientAuthContext";
import PatientRoutes from "@/routes/PatientRoutes";

//Summary
import DailySummaryReport from "@/modules/dailysummary/components/DailySummaryReport";
import Analytics from "@/modules/labperformancestat/Pages/Analytics";
import LabPerformanceStats from "@/modules/labperformancestat/Pages/LabPerformanceStats";

import { PWAInstallPrompt } from './components/pwa/PWAInstallPrompt';
import { OfflineIndicator } from "./components/pwa/OfflineIndicator";
import CreateLabForm from './labflow-admin/superadmin/components/CreateLabForm';
import LabflowRadiologyTemplatesPage from './labflow-admin/labflow-tests& templates/pages/LabflowRadiologyTemplatesPage';
import LabflowRadiologyTemplateEditorPage from './labflow-admin/labflow-tests& templates/components/LabflowRadiologyTemplateEditorPage';
import LabTemplateEditorPage from './modules/labs/components/lab-templates/LabTemplateEditorPage';

const queryClient = new QueryClient();

export default function App() {
  const { ready, needsOnboarding } = useAppReady();
  const { user, hydrated } = useAuth();

  if (!hydrated || !ready) return <LoadingScreen />;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        {/* ⚠️ No BrowserRouter here */}
        {/* <SuperAdminAuthProvider> */}
        <Toaster />

        <OfflineIndicator />
        <PWAInstallPrompt />

        {/* 🔓 Public / Unauth routes */}
        {!user && (
          <Routes>
            <Route path="/patient-login" element={
              <PatientAuthProvider>
                <PatientLogin />
              </PatientAuthProvider>
            } />
            {/* Patient-facing routes (unauth) */}
            <Route
              path="/patient/*"
              element={
                <PatientAuthProvider>
                  <PatientRoutes />
                </PatientAuthProvider>
              }
            />

            {/* Auth */}
            <Route path="/login" element={<Login />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgetPassword />} />
            {/* <Route path="/signup" element={<Signup />} /> */}

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        )}

        {/* 🔒 Onboarding */}
        {user && needsOnboarding && (
          <Routes>
            <Route
              path="*"
              element={
                <DashboardLayout forceSettings>
                  <Settings isOnboarding />
                </DashboardLayout>
              }
            />
          </Routes>
        )}

        {/* ✅ Main app */}
        {user && !needsOnboarding && (
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Dashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/tests"
              element={
                <ProtectedRoute permission="view_tests_results">
                  <DashboardLayout>
                    <TestsDisplay />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/test-creation"
              element={
                <ProtectedRoute permission="view_tests_catalog">
                  <DashboardLayout>
                    <TestCreation />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
//-----------------------------Templates---------------------------------------------
            <Route
              path="/lab-templates"
              element={
                <ProtectedRoute permission="templates">
                  <DashboardLayout>
                    <LabTemplatesPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/lab/templates/new"
              element={
                <ProtectedRoute permission="create_templates">
                  <DashboardLayout>
                    <LabTemplateEditorPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/lab/templates/:id"
              element={
                <ProtectedRoute permission="edit_templates">
                  <DashboardLayout>
                    <LabTemplateEditorPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
//--------------------------- Health Health Packages----------------------------------
            <Route
              path="/health-packages"
              element={
                <ProtectedRoute permission="custom_health_pack">
                  <DashboardLayout>
                    <HealthPackagesPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
//--------------------------- Daily Summary Report------------------------------------
            <Route
              path="/daily-summary"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <DailySummaryReport />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
//--------------------- Lab performance Stat Summary--------------
            <Route
              path="lab-performance"
              element={
                <ProtectedRoute permission="view_lab_analytics" >
                  <DashboardLayout>
                    <LabPerformanceStats />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />


            <Route
              path="/reports"
              element={
                <ProtectedRoute permission="view_reports">
                  <DashboardLayout>
                    <Reports />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patients"
              element={
                <ProtectedRoute permission="view_patients">
                  <DashboardLayout>
                    <Patients />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient-registration"
              element={
                <ProtectedRoute permission="add_patient">
                  <DashboardLayout>
                    <PatientRegistration />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patients/:patientId"
              element={
                <ProtectedRoute permission="view_patients">
                  <DashboardLayout>
                    <PatientProfile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/appointments"
              element={
                <ProtectedRoute permission="view_appointments">
                  <DashboardLayout>
                    <Appointments />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/sample-collection"
              element={
                <ProtectedRoute permission="collect_samples">
                  <DashboardLayout>
                    <SampleCollection />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/generate-report/:id"
              element={
                <ProtectedRoute permission="generate_report">
                  <DashboardLayout>
                    <GenerateReport />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/patient-test-result/:id"
              element={
                <ProtectedRoute permission="view_results">
                  <DashboardLayout>
                    <ViewPatientResult />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/test-results/report/:patientTestId"
              element={
                <ProtectedRoute permission="write_report">
                  <DashboardLayout>
                    <WriteReportPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/technician/start-processing/:id"
              element={
                <ProtectedRoute permission="process_tests">
                  <DashboardLayout>
                    <StartProcessing />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/finance"
              element={
                <ProtectedRoute permission="view_finance">
                  <DashboardLayout>
                    <Finance />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor-referrals"
              element={
                <ProtectedRoute permission="view_referrals">
                  <DashboardLayout>
                    <DoctorReferrals />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/user-management"
              element={
                <ProtectedRoute permission="view_users">
                  <DashboardLayout>
                    <UserManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/user-management/roles"
              element={
                <ProtectedRoute permission="view_roles">
                  <DashboardLayout>
                    <RolesTab />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/add-user"
              element={
                <ProtectedRoute permission="assign_roles">
                  <DashboardLayout>
                    <AddUserScreen />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute permission="view_settings">
                  <DashboardLayout>
                    <Settings />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Profile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Clinic */}
            <Route
              path="/clinic/dashboard"
              element={
                <ProtectedRoute permission="view_clinic_dashboard">
                  <DashboardLayout>
                    <DoctorDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/clinic/opd-visit/:patientId"
              element={
                <ProtectedRoute permission="write_opd_notes">
                  <DashboardLayout>
                    <OPDVisitPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Inventory */}
            <Route
              path="/inventory"
              element={
                <ProtectedRoute permission="view_inventory">
                  <DashboardLayout>
                    <Inventory />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Super Admin */}
            <Route
              path="/super-admin/dashboard"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* <Route
                path="/admin/signup"
                element={
                  <ProtectedRoute permission="super_admin_access">
                    <Signup />
                  </ProtectedRoute>
                }
              /> */}

            <Route
              path="/admin/create-lab"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <CreateLabForm />
                </ProtectedRoute>
              }
            />


            <Route
              path="/super-admin/billing"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminBilling />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/labs"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminLabManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* ---------Test & Templates */}
            <Route
              path="/super-admin/tests-templates"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <LabflowTestsTemplatesPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/tests-templates/radiology"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <LabflowRadiologyTemplatesPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/tests-templates/radiology/new"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <LabflowRadiologyTemplateEditorPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/tests-templates/radiology/:id"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <LabflowRadiologyTemplateEditorPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />


            <Route
              path="/super-admin/users"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminUserManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/referrals"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminReferralManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/support"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminSupport />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/super-admin/settings"
              element={
                <ProtectedRoute permission="super_admin_access">
                  <DashboardLayout>
                    <SuperAdminSettings />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Patient routes (no staff context) */}
            <Route
              path="/patient/*"
              element={
                <PatientAuthProvider>
                  <PatientRoutes />
                </PatientAuthProvider>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
        {/* </SuperAdminAuthProvider> */}
      </TooltipProvider>
    </QueryClientProvider>
  );
}
