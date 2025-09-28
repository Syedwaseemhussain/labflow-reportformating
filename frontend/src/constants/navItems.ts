import {
  Home, Users, FlaskConical, FileText, Settings, DollarSign,
  UserPlus, TestTube, Bell, Stethoscope, ClipboardList, Microscope, Banknote, Package
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";


export function navItems(labType: string) {
  const { inventoryEnabled } = useLabFormat();
  const navItems =  [
    { label: "Dashboard", path: "/dashboard", icon: Home },
    { label: "Test Creation", path: "/test-creation", icon: FlaskConical, permission: "view_tests_catalog" },
    { label: "Patients", path: "/patients", icon: Users, permission: "view_patients" },
    ...(Array.isArray(labType) && (labType.includes("Pathology") || labType.includes("Pathology+Radiology"))
      ? [{
        label: "Sample Collection",
        path: "/sample-collection",
        icon: TestTube,
        permission: "collect_samples",
      }]
      : []
    ),
    // { label: "Appointments", path: "/appointments", icon: ClipboardList, permission: "view_appointments" },
    { label: "Tests Management", path: "/tests", icon: Microscope, permission: "view_tests_results" },
    { label: "Reports", path: "/reports", icon: FileText, permission: "view_reports" },
    { label: "Finance", path: "/finance", icon: Banknote, permission: "view_finance" },
    ...(inventoryEnabled ? [
      { label: "Inventory", path: "/inventory", icon: Package, permission: "view_inventory" },
    ] : []),
    { label: "Doctor Referrals", path: "/doctor-referrals", icon: Stethoscope, permission: "view_referrals" },
    { label: "User Management", path: "/user-management", icon: Users, permission: "view_users" },
    { label: "Settings", path: "/settings", icon: Settings, permission: "view_settings" }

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