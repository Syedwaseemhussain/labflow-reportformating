// src/routes/LabAppRoutes.tsx
import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { lazy, Suspense } from 'react';
import LoadingScreen from "@/components/LoadingScreen";


// Import pages
import Dashboard from "@/pages/Dashboard";
import Profile from "@/pages/Profile";
import Appointments from "@/pages/Appointments";
import AddUserScreen from "@/pages/AddUserScreen";
import Settings from "@/pages/Settings";

import TestsDisplay from "@/modules/labs/pages/TestsDisplay";
import TestCreation from "@/modules/labs/pages/TestCreation";
const Reports = lazy(() => import("@/modules/labs/pages/Reports"));
import GenerateReport from "@/modules/labs/pages/TestResults/GenerateReport";
import ViewPatientResult from "@/modules/labs/pages/TestResults/ViewPatientResult";
import WriteReportPage from "@/modules/labs/pages/TestResults/WriteReportPage";
import StartProcessing from "@/modules/labs/pages/TestResults/StartProcessing";

import LabTemplatesPage from "@/modules/labs/components/lab-templates/LabTemplatesPage";
import LabTemplateEditorPage from "@/modules/labs/components/lab-templates/LabTemplateEditorPage";
import HealthPackagesPage from "@/modules/labs/pages/HealthPackagesPage";

const Patients = lazy(() => import("@/modules/patients/pages/Patients"));
import PatientRegistration from "@/modules/patients/pages/PatientRegistration";
import PatientProfile from "@/modules/patients/pages/PatientProfile";

import SampleCollection from "@/modules/sample-collection/Pages/SampleCollection";
import DoctorReferrals from "@/modules/staff/referal-doctors/pages/DoctorReferrals";

import UserManagement from "@/modules/usermanagement/pages/Usermanagement";
import RolesTab from "@/modules/usermanagement/pages/RolesTab";

import DailySummaryReport from "@/modules/dailysummary/components/DailySummaryReport";
const LabPerformanceStats = lazy(() => import("@/modules/labperformancestat/Pages/LabPerformanceStats"));
const Finance = lazy(() => import("@/modules/finances/pages/Finance"));
const Inventory = lazy(() => import("@/modules/inventory/pages/Inventory"));

export default function LabAppRoutes() {
    return (
        <Suspense fallback={<LoadingScreen />}>
            <Routes>

                {/* Base redirect */}
                <Route index element={<Navigate to="/dashboard" replace />} />

                {/* Dashboard */}
                <Route path="dashboard" element={
                    <ProtectedRoute>
                        <DashboardLayout>
                            <Dashboard />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Tests */}
                <Route path="tests" element={
                    <ProtectedRoute permission="view_tests_results">
                        <DashboardLayout>
                            <TestsDisplay />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="test-creation" element={
                    <ProtectedRoute permission="view_tests_catalog">
                        <DashboardLayout>
                            <TestCreation />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Templates */}
                <Route path="templates" element={
                    <ProtectedRoute permission="templates">
                        <DashboardLayout>
                            <LabTemplatesPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="templates/new" element={
                    <ProtectedRoute permission="create_templates">
                        <DashboardLayout>
                            <LabTemplateEditorPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="templates/:id" element={
                    <ProtectedRoute permission="edit_templates">
                        <DashboardLayout>
                            <LabTemplateEditorPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Health Packages */}
                <Route path="health-packages" element={
                    <ProtectedRoute permission="custom_health_pack">
                        <DashboardLayout>
                            <HealthPackagesPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Daily Summary */}
                <Route path="daily-summary" element={
                    <ProtectedRoute>
                        <DashboardLayout>
                            <DailySummaryReport />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Lab Performance */}
                <Route path="lab-performance" element={
                    <ProtectedRoute permission="view_lab_analytics">
                        <DashboardLayout>
                            <LabPerformanceStats />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Reports */}
                <Route path="reports" element={
                    <ProtectedRoute permission="view_reports">
                        <DashboardLayout>
                            <Reports />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Patients */}
                <Route path="patients" element={
                    <ProtectedRoute permission="view_patients">
                        <DashboardLayout>
                            <Patients />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="patient-registration" element={
                    <ProtectedRoute permission="add_patient">
                        <DashboardLayout>
                            <PatientRegistration />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="patients/:patientId" element={
                    <ProtectedRoute permission="view_patients">
                        <DashboardLayout>
                            <PatientProfile />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Appointments */}
                <Route path="appointments" element={
                    <ProtectedRoute permission="view_appointments">
                        <DashboardLayout>
                            <Appointments />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Sample Collection */}
                <Route path="sample-collection" element={
                    <ProtectedRoute permission="view_sample_collections">
                        <DashboardLayout>
                            <SampleCollection />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Test Results */}
                <Route path="generate-report/:id" element={
                    <ProtectedRoute permission="generate_report">
                        <DashboardLayout>
                            <GenerateReport />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="patient-test-result/:id" element={
                    <ProtectedRoute permission="view_results">
                        <DashboardLayout>
                            <ViewPatientResult />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="test-results/report/:patientTestId" element={
                    <ProtectedRoute permission="write_report">
                        <DashboardLayout>
                            <WriteReportPage />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="technician/start-processing/:id" element={
                    <ProtectedRoute permission="process_tests">
                        <DashboardLayout>
                            <StartProcessing />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Finance */}
                <Route path="finance" element={
                    <ProtectedRoute permission="view_finance">
                        <DashboardLayout>
                            <Finance />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Doctor Referrals */}
                <Route path="doctor-referrals" element={
                    <ProtectedRoute permission="view_doctor_referrals">
                        <DashboardLayout>
                            <DoctorReferrals />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

            // Inventory Route
                <Route path="inventory" element={
                    <ProtectedRoute permission="view_inventory">
                        <DashboardLayout>
                            <Inventory />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* User Management */}
                <Route path="user-management" element={
                    <ProtectedRoute permission="view_users">
                        <DashboardLayout>
                            <UserManagement />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="user-management/roles" element={
                    <ProtectedRoute permission="view_roles">
                        <DashboardLayout>
                            <RolesTab />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                <Route path="add-user" element={
                    <ProtectedRoute permission="assign_roles">
                        <DashboardLayout>
                            <AddUserScreen />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Settings */}
                <Route path="settings" element={
                    <ProtectedRoute permission="view_settings">
                        <DashboardLayout>
                            <Settings />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Profile */}
                <Route path="profile" element={
                    <ProtectedRoute>
                        <DashboardLayout>
                            <Profile />
                        </DashboardLayout>
                    </ProtectedRoute>
                } />

                {/* Catch-all */}
                <Route path="*" element={<Navigate to="/lab/dashboard" replace />} />
            </Routes>
        </Suspense>
    );
}