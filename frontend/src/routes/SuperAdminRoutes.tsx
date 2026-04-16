// src/routes/SuperAdminRoutes.tsx
import { Routes, Route, Navigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import SuperAdminProtectedRoute from "@/components/auth/SuperAdminProtectedRoute";


// SuperAdmin pages
import SuperAdminDashboard from "@/labflow-admin/superadmin/pages/SuperAdminDashboard";
import SuperAdminBilling from "@/labflow-admin/superadmin/pages/SuperAdminBilling";
import SuperAdminLabManagement from "@/labflow-admin/superadmin/pages/SuperAdminLabManagement";
import SuperAdminUserManagement from "@/labflow-admin/superadmin/pages/SuperAdminUserManagement";
import SuperAdminReferralManagement from "@/labflow-admin/superadmin/pages/SuperAdminReferralManagement";
import SuperAdminSupport from "@/labflow-admin/superadmin/pages/SuperAdminSupport";
import SuperAdminSettings from "@/labflow-admin/superadmin/pages/SuperAdminSettings";
import SuperAdminAuditLog from "@/labflow-admin/superadmin/pages/SuperAdminAuditLog";
import CreateLabForm from "@/labflow-admin/superadmin/components/CreateLabForm";
import LabflowTestsTemplatesPage from "@/labflow-admin/labflow-tests& templates/pages/LabflowTestsTemplatesPage";
import LabflowRadiologyTemplatesPage from "@/labflow-admin/labflow-tests& templates/pages/LabflowRadiologyTemplatesPage";
import LabflowRadiologyTemplateEditorPage from "@/labflow-admin/labflow-tests& templates/components/LabflowRadiologyTemplateEditorPage";

export default function SuperAdminRoutes() {
  return (
    <Routes>
      {/* Base redirect */}
      <Route index element={<Navigate to="/labflow_admin/dashboard" replace />} />
      
      {/* Dashboard */}
      <Route path="dashboard" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminDashboard />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Create Lab */}
      <Route path="create-lab" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <CreateLabForm />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Billing */}
      <Route path="billing" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminBilling />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Lab Management */}
      <Route path="labs" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminLabManagement />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Tests & Templates */}
      <Route path="tests-templates" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <LabflowTestsTemplatesPage />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Radiology Templates */}
      <Route path="tests-templates/radiology" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <LabflowRadiologyTemplatesPage />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      <Route path="tests-templates/radiology/new" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <LabflowRadiologyTemplateEditorPage />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      <Route path="tests-templates/radiology/:id" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <LabflowRadiologyTemplateEditorPage />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* User Management */}
      <Route path="users" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminUserManagement />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Referral Management */}
      <Route path="referrals" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminReferralManagement />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Support */}
      <Route path="support" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminSupport />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Audit Log */}
      <Route path="audit-log" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminAuditLog />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />

      {/* Settings */}
      <Route path="settings" element={
        <SuperAdminProtectedRoute>
          <DashboardLayout>
            <SuperAdminSettings />
          </DashboardLayout>
        </SuperAdminProtectedRoute>
      } />
      
      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/labflow_admin/dashboard" replace />} />
    </Routes>
  );
}