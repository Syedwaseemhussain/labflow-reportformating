import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { UserProvider } from "@/contexts/UserContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import TestsDisplay from "./pages/TestsDisplay";
import TestManagement from "./pages/TestManagement";
import Reports from "./pages/Reports";
import Patients from "./pages/Patients";
import PatientRegistration from "./pages/PatientRegistration";
import PatientProfile from "./pages/PatientProfile";
import Appointments from "./pages/Appointments";
import Finance from "./pages/Finance";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";
import Index from "./pages/Index";
import UserManagement from "./pages/Usermanagement";
import AddUserScreen from "./pages/AddUserScreen";
import TestCreation from "./pages/TestCreation";
import Inventory from "./pages/Inventory";
import DoctorReferrals from "./pages/DoctorReferrals";
import GenerateReport from "@/pages/TestResults/GenerateReport";
import ViewPatientResult from "@/pages/TestResults/ViewPatientResult";
import StartProcessing from "@/pages/TestResults/StartProcessing";
import WriteReportPage from "@/pages/TestResults/WriteReportPage";
import { ThemeProvider } from "@/contexts/ThemeContext";
import  { useLabFormat } from "@/hooks/useLabFormat";
import Profile from "./pages/Profile";


const queryClient = new QueryClient();

const App = () => {
    useLabFormat();

    return(

  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <UserProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Dashboard Routes - All Roles */}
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

            {/* Tests Routes - Technician, Manager, Owner */}
            <Route
              path="/tests"
              element={
                <ProtectedRoute allowedRoles={["technician", "manager", "owner"]}>
                  <DashboardLayout>
                    <TestsDisplay />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Test Management Routes - Manager, Owner */}
            <Route
              path="/test-management"
              element={
                <ProtectedRoute allowedRoles={["manager", "owner"]}>
                  <DashboardLayout>
                    <TestManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Test Management Routes - Manager, Owner */}
            <Route
              path="/test-creation"
              element={
                <ProtectedRoute allowedRoles={["manager", "owner"]}>
                  <DashboardLayout>
                    <TestCreation />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Reports Routes - Receptionist, Manager, Owner */}
            <Route
              path="/reports"
              element={
                <ProtectedRoute allowedRoles={["receptionist", "manager", "owner"]}>
                  <DashboardLayout>
                    <Reports />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Patients Routes - Receptionist, Manager, Owner */}
            <Route
              path="/patients"
              element={
                <ProtectedRoute allowedRoles={["receptionist", "manager", "owner"]}>
                  <DashboardLayout>
                    <Patients />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Patients Routes - Receptionist, Manager, Owner */}
            <Route
              path="/patient-registration"
              element={
                <ProtectedRoute allowedRoles={["receptionist", "manager", "owner"]}>
                  <DashboardLayout>
                    <PatientRegistration />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Patient Profile Routes */}
            <Route path="/patients/:patientId" element={<PatientProfile />} />

            {/* Appointments Routes - Receptionist, Manager, Owner */}
            <Route
              path="/appointments"
              element={
                <ProtectedRoute allowedRoles={["receptionist", "manager", "owner"]}>
                  <DashboardLayout>
                    <Appointments />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Generate Report Page - Technician, Manager, Owner */}
            <Route
              path="/generate-report/:id"
              element={
                <ProtectedRoute allowedRoles={["technician", "manager", "owner"]}>
                  <DashboardLayout>
                    <GenerateReport />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* View Patient Test Result Page - Technician, Manager, Owner */}
            <Route
              path="/patient-test-result/:id"
              element={
                <ProtectedRoute allowedRoles={["technician", "manager", "owner"]}>
                  <DashboardLayout>
                    <ViewPatientResult />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* Doctor Write Report Page - Manager, Owner */}
            <Route
              path="/test-results/report/:patientTestId"
              element={
                <ProtectedRoute allowedRoles={["manager", "owner"]}>
                  <DashboardLayout>
                    <WriteReportPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />


            {/* Start Processing Page - Technician Only */}
            <Route
              path="/technician/start-processing/:id"
              element={
                <ProtectedRoute allowedRoles={["technician"]}>
                  <DashboardLayout>
                    <StartProcessing />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />


            {/* Finance Routes - Manager, Owner */}
            <Route
              path="/finance"
              element={
                <ProtectedRoute allowedRoles={["manager", "owner"]}>
                  <DashboardLayout>
                    <Finance />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* Inventory Route*/}
            <Route path="/inventory" element={<Inventory />} />

            {/* Dr Referral Route*/}
            <Route path="/doctor-referrals" element={<DoctorReferrals />} />

            {/* Notifications Routes - All Roles */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Notifications />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            {/* User Management - Only Owner */}
            <Route
              path="/user-management"
              element={
                <ProtectedRoute allowedRoles={["owner"]}>
                  <DashboardLayout>
                    <UserManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/add-user"
              element={
                <ProtectedRoute allowedRoles={["owner"]}>
                  <DashboardLayout>
                    <AddUserScreen />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
             <Route path="/profile" element={<Profile />} />

            {/* Settings Routes - Manager, Owner */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={["manager", "owner"]}>
                  <DashboardLayout>
                    <Settings />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Catch all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </UserProvider>
    </TooltipProvider>
  </QueryClientProvider>
)};

export default App;
