import {
  Home, Users, FlaskConical, FileText, Settings, DollarSign,
  UserPlus, TestTube, Bell, Stethoscope, ClipboardList, Microscope, Banknote
} from "lucide-react";


export const navItems = [
  { label: "Dashboard", path: "/dashboard", icon: Home },
  { label: "Test Creation", path: "/test-creation", icon: FlaskConical, permission: "view_tests_catalog" },
  { label: "Patients", path: "/patients", icon: Users, permission: "view_patients" },
 // { label: "Appointments", path: "/appointments", icon: ClipboardList, permission: "view_appointments" },
  { label: "Tests Management", path: "/tests", icon: Microscope, permission: "view_tests_results" },
  { label: "Reports", path: "/reports", icon: FileText, permission: "view_reports" },
  { label: "Finance", path: "/finance", icon: Banknote , permission: "view_finance" },
  { label: "Doctor Referrals", path: "/doctor-referrals", icon: Stethoscope, permission: "view_referrals" },
  { label: "User Management", path: "/user-management", icon: Users, permission: "view_users" },
  { label: "Settings", path: "/settings", icon: Settings, permission: "view_settings" },
 // { label: "Clinic Dashboard",path: "/clinic/dashboard",icon: Stethoscope,roles: ["manager", "owner"],  }

];
