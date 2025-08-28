/**
 * 🔐 ROUTE PERMISSION SYSTEM (Permission-based, not role-based)
 * Each route is wrapped with <ProtectedRoute permission="xyz">
 * Permissions are dynamically assigned via RolesTab system
 * This replaces legacy allowedRoles[] checks
 */

import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
//import { UserProvider } from "@/contexts/UserContext";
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
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import Unauthorized from "./pages/Unauthorized";
import Index from "./pages/Index";
import UserManagement from "@usermanagement/pages/Usermanagement";
import AddUserScreen from "./pages/AddUserScreen";
import TestCreation from "@labs/pages/TestCreation";
import Inventory from "@inventory/pages/Inventory";
import DoctorReferrals from "@doctor-referrals/pages/DoctorReferrals";
import GenerateReport from "@labs/pages/TestResults/GenerateReport";
import ViewPatientResult from "@labs/pages/TestResults/ViewPatientResult";
import StartProcessing from "@labs/pages/TestResults/StartProcessing";
import WriteReportPage from "@labs/pages/TestResults/WriteReportPage";
import { ThemeProvider } from "@/contexts/ThemeContext";
import  { useLabFormat } from "@/hooks/useLabFormat";
import Profile from "./pages/Profile";
import VerifyEmail from "./pages/VerifyEmail";
import ForgetPassword from "@/pages/ForgetPassword";
import RolesTab from "@usermanagement/pages/RolesTab";
// Clinic Module Imports
import DoctorDashboard from "@clinic/pages/DoctorDashboard";
import OPDVisitPage from "@clinic/pages/OPDVisitPage";

//SuperAdmin
import SuperAdminDashboard from '@superadmin/pages/SuperAdminDashboard';
import SuperAdminBilling from '@superadmin/pages/SuperAdminBilling';
import SuperAdminLabManagement from '@superadmin/pages/SuperAdminLabManagement';
import SuperAdminUserManagement from '@superadmin/pages/SuperAdminUserManagement';
import SuperAdminReferralManagement from '@superadmin/pages/SuperAdminReferralManagement';
import SuperAdminSupport from '@superadmin/pages/SuperAdminSupport';
import SuperAdminSettings from '@superadmin/pages/SuperAdminSettings';
import { SuperAdminAuthProvider } from "@/contexts/DummySuperAdminAuthContext";
//import SuperAdminProtectedRoute from "@/routes/SuperAdminProtectedRoute";

//Patients Reports Accessible
import PatientLogin from "@/pages/PatientLogin";
import { PatientAuthProvider } from "@/contexts/PatientAuthContext";
import PatientRoutes from "@/routes/PatientRoutes";




const queryClient = new QueryClient();

const App = () => {
     const { ready,  needsOnboarding} = useAppReady();
     //const { ready, user, needsOnboarding, hydrated } = useAppReady();
    const {user, hydrated} =useAuth();
    //console.log("APP: hydrated", hydrated, "user", user);
       if (!hydrated) return <LoadingScreen />;
        //if (hydrated && !user) return <Navigate to="/login" replace />;
    // 1. No user: show login/signup
    if (!user) {
      return (
        <>
          <Toaster />
          <Routes>
            {/* ✅ Patient routes (even if no user is logged in) */}
            <Route
              path="/patient-portal/*"
              element={
                <PatientAuthProvider>
                  <PatientRoutes />
                </PatientAuthProvider>
              }
            />

            {/* ✅ Auth routes */}
            <Route path="/login" element={<Login />} />
            <Route
              path="/patient-login"
              element={
                <PatientAuthProvider>
                  <PatientLogin />
                </PatientAuthProvider>
              }
            />

            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgetPassword />} />


            {/* ✅ Fallback route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </>
      );
    }


    // 2. User present but settings are missing/null or settingsCompleted is false
    if (needsOnboarding) {
      return (
         // <BrowserRouter>
            <QueryClientProvider client={queryClient}>
              <TooltipProvider>

                  <Toaster />
                  <DashboardLayout  forceSettings>
                    <Settings isOnboarding />
                  </DashboardLayout>

              </TooltipProvider>
            </QueryClientProvider>
          //</BrowserRouter>
        );
      }

    // 3. If reached here, user is logged in AND settings are ready, render rest of the app


    return(
        //<BrowserRouter>
     <QueryClientProvider client={queryClient}>
       <TooltipProvider>

         <Toaster />
            <Routes>

                {/* Dashboard → Accessible to all logged-in users */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Dashboard />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Tests Display → Only users with view_tests permission */}
            <Route path="/tests" element={
              <ProtectedRoute permission="view_tests_results">
                <DashboardLayout>
                  <TestsDisplay />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Test Management → Users with manage_tests can modify test configs
            <Route path="/test-management" element={
              <ProtectedRoute permission="manage_tests">
                <DashboardLayout>
                  <TestManagement />
                </DashboardLayout>
              </ProtectedRoute>
            } />*/}

            {/* Test Creation → Users with create_test can define new test types */}
            <Route path="/test-creation" element={
              <ProtectedRoute permission="view_tests_catalog">
                <DashboardLayout>
                  <TestCreation />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Reports → Users who can view all patient test reports */}
            <Route path="/reports" element={
              <ProtectedRoute permission="view_reports">
                <DashboardLayout>
                  <Reports />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Patients → Users with view_patients can access patient records */}
            <Route path="/patients" element={
              <ProtectedRoute permission="view_patients">
                <DashboardLayout>
                  <Patients />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Patient Registration → Only allowed to add_patient permission holders */}
            <Route path="/patient-registration" element={
              <ProtectedRoute permission="add_patient">
                <DashboardLayout>
                  <PatientRegistration />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Patient Profile → Dynamic route to view a single patient */}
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


            {/* Appointments → Controlled via view_appointments */}
            <Route path="/appointments" element={
              <ProtectedRoute permission="view_appointments">
                <DashboardLayout>
                  <Appointments />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Sample Collection */}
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

            {/* Report Generation → Technician/Manager can generate reports */}
            <Route path="/generate-report/:id" element={
              <ProtectedRoute permission="generate_report">
                <DashboardLayout>
                  <GenerateReport />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* View Results → For report viewing access only */}
            <Route path="/patient-test-result/:id" element={
              <ProtectedRoute permission="view_results">
                <DashboardLayout>
                  <ViewPatientResult />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Write Report → Doctors with write_report can write their comments */}
            <Route path="/test-results/report/:patientTestId" element={
              <ProtectedRoute permission="write_report">
                <DashboardLayout>
                  <WriteReportPage />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Start Processing → Lab Technician view for processing samples */}
            <Route path="/technician/start-processing/:id" element={
              <ProtectedRoute permission="process_tests">
                <DashboardLayout>
                  <StartProcessing />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Finance → Allowed to users with view_finance access only */}
            <Route path="/finance" element={
              <ProtectedRoute permission="view_finance">
                <DashboardLayout>
                  <Finance />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Doctor Referrals → Doctors or admins who can view_referrals */}
            <Route path="/doctor-referrals" element={
              <ProtectedRoute permission="view_referrals">
                <DashboardLayout>
                  <DoctorReferrals />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* User Management → Only for manage_users access */}
            <Route path="/user-management" element={
              <ProtectedRoute permission="view_users">
                <DashboardLayout>
                  <UserManagement />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* User Management → Only for manage_users access */}
              <Route path="/user-management/roles" element={
                <ProtectedRoute permission="view_roles">
                  <DashboardLayout>
                         <RolesTab />
                  </DashboardLayout>
                </ProtectedRoute>
              } />

            {/* Add User Screen → For role assignment users only */}
            <Route path="/add-user" element={
              <ProtectedRoute permission="assign_roles">
                <DashboardLayout>
                  <AddUserScreen />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* Settings → Restricted to users with access_settings permission */}
            <Route path="/settings" element={
              <ProtectedRoute permission="view_settings">
                <DashboardLayout>
                  <Settings />
                </DashboardLayout>
              </ProtectedRoute>
            } />

            {/* User Profile → Currently logged-in user info/settings */}
            <Route  path="/profile" element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Profile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

             {/* Clinic Module Routes */}
                      <Route path="/clinic/dashboard" element={
                        <ProtectedRoute permission="view_clinic_dashboard">
                          <DashboardLayout>
                            <DoctorDashboard />
                          </DashboardLayout>
                        </ProtectedRoute>
                      } />

                      <Route path="/clinic/opd-visit/:patientId" element={
                        <ProtectedRoute permission="write_opd_notes">
                          <DashboardLayout>
                            <OPDVisitPage />
                          </DashboardLayout>
                        </ProtectedRoute>
                      } />


                  {/* Inventory Routes */}
                  <Route path="/inventory" element={
                      <ProtectedRoute permission="view_inventory">
                        <DashboardLayout>
                          <Inventory />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />


                  {/* Super Admin Routes */}
                {/*  <SuperAdminAuthProvider>
                    <Route
                      path="/super-admin/dashboard"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminDashboard />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/billing"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminBilling />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/labs"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminLabManagement />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/users"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminUserManagement />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/referrals"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminReferralManagement />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/support"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminSupport />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />

                    <Route
                      path="/super-admin/settings"
                      element={
                        <SuperAdminProtectedRoute  permission="super_admin_access">
                          <DashboardLayout>
                            <SuperAdminSettings />
                          </DashboardLayout>
                        </SuperAdminProtectedRoute>
                      }
                    />
                  </SuperAdminAuthProvider> */}


                {/* ✅ Patient routes without staff context */}
                <Route
                  path="/patient/*"
                  element={
                    <PatientAuthProvider>
                      <PatientRoutes />
                    </PatientAuthProvider>
                  }
                />

            {/* Catch all */}
            <Route path="*" element={<NotFound />} />
         </Routes>

      </TooltipProvider>
     </QueryClientProvider>
     //</BrowserRouter>
  );

}
export default App;
