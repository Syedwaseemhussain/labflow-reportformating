import {
  Home, Users, FlaskConical, FileText, Settings, DollarSign,
  UserPlus, TestTube, Bell, Stethoscope, ClipboardList, Microscope, Banknote, Package
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";


export function navItems(labType: string) {
  const { inventoryEnabled, sampleCollectionEnabled } = useLabFormat();
  const navItems = [
    { label: "Dashboard", path: "/dashboard", icon: Home },

    { label: "Register Patients", path: "/patients", icon: Users, permission: "view_patients" },

    ...(sampleCollectionEnabled &&
      Array.isArray(labType) &&
      (labType.includes("Pathology") || labType.includes("Pathology+Radiology"))
      ? [
        {
          label: "Collect Samples",
          path: "/sample-collection",
          icon: TestTube,
          permission: "collect_samples",
        },
      ]
      : []),


    // { label: "Appointments", path: "/appointments", icon: ClipboardList, permission: "view_appointments" },
    { label: "Enter Test Results ", path: "/tests", icon: Microscope, permission: "view_tests_results" },
    { label: "Print & Share Reports", path: "/reports", icon: FileText, permission: "view_reports" },
    {
      label: "Accounts & Finance", path: "/finance", icon: Banknote,
      permission: "view_finance", tooltip: "View invoices, expenses, and doctor commissions."
    },
    {
      label: "Lab Performance Stats",
      path: "/lab-performance",
      icon: ClipboardList, // or BarChart3 for a chart icon
      permission: "view_lab_analytics",
      tooltip: "View lab performance trends, test counts & revenue stats.",
    },
    ...(inventoryEnabled ? [
      {
        label: "Track Inventory", path: "/inventory", icon: Package,
        permission: "view_inventory", tooltip: "Manage Lab supplies & stock",
      },
    ] : []),
    {
      label: "Doctor Referrals", path: "/doctor-referrals", icon: Stethoscope,
      permission: "view_referrals", tooltip: "Manage partner doctors and their commissions."
    },
    {
      label: "Manage  Lab Tests", path: "/test-creation", icon: FlaskConical,
      permission: "view_tests_catalog", tooltip: "Manage lab tests, ranges, and pricing."
    },
    {
      label: "Manage Staff", path: "/user-management", icon: Users,
      permission: "view_users", tooltip: "Manage Staff Accounts & Roles"
    },
    {
      label: "Lab Settings", path: "/settings", icon: Settings,
      permission: "view_settings", tooltip: "Update lab profile, branding, and system preferences."
    }

    // { label: "Clinic Dashboard",path: "/clinic/dashboard",icon: Stethoscope,roles: ["manager", "owner"],  }

  ];
  return navItems;
}

//----------------------- Super/LabFlow Admin-----------------------------
// SUPERADMIN NAV ITEMS (Const)
export const superAdminNavItems = [
  { label: "Dashboard", path: "/super-admin/dashboard", icon: Home, permission: "super_admin_access" },
  { label: "Lab Management", path: "/super-admin/labs", icon: FlaskConical, permission: "super_admin_access" },
  { label: "User Management", path: "/super-admin/users", icon: Users, permission: "super_admin_access" },
  { label: "Billing", path: "/super-admin/billing", icon: DollarSign, permission: "super_admin_access" },
  { label: "Referrals", path: "/super-admin/referrals", icon: ClipboardList, permission: "super_admin_access" },
  { label: "Support", path: "/super-admin/support", icon: Bell, permission: "super_admin_access" },
  { label: "Settings", path: "/super-admin/settings", icon: Settings, permission: "super_admin_access" },
];