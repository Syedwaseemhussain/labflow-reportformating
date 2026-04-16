import {
  Home, Users, FlaskConical, FileText, Settings, DollarSign,
  UserPlus, TestTube, Bell, Stethoscope, ClipboardList, Microscope, Banknote, Package,
  Beaker, ScrollText
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";


export function navItems(labType: string) {
  const { inventoryEnabled, sampleCollectionMode } = useLabFormat();
  const navItems = [
    { label: "Dashboard", path: "/lab/dashboard", icon: Home },

    { label: "Register Patients", path: "/lab/patients", icon: Users, permission: "view_patients" },

    ...(sampleCollectionMode === 'advanced' &&
      Array.isArray(labType) &&
      (labType.includes("Pathology") || labType.includes("Pathology+Radiology"))
      ? [
        {
          label: "Collect Samples",
          path: "/lab/sample-collection",
          icon: TestTube,
          permission: "view_sample_collections",
        },
      ]
      : []),

    // { label: "Appointments", path: "/appointments", icon: ClipboardList, permission: "view_appointments" },
    { label: "Enter Test Results ", path: "/lab/tests", icon: Microscope, permission: "view_tests_results" },
    { label: "Print & Share Reports", path: "/lab/reports", icon: FileText, permission: "view_reports" },
    {
      label: "Accounts & Finance", path: "/lab/finance", icon: Banknote,
      permission: "view_finance", tooltip: "View invoices, expenses, and doctor commissions.",
      subItems: [
        {
          label: "Overview",
          path: "/lab/finance#overview",
          tooltip: "Manage patient invoices and payments"
        },
        {
          label: "Invoices & Payments",
          path: "/lab/finance#income",
          tooltip: "Manage patient invoices and payments"
        },
        {
          label: "Expenses",
          path: "/lab/finance#expense",
          tooltip: "Track lab expenses and costs"
        },
        {
          label: "Panel Doctor Incentives",
          path: "/lab/finance#commission",
          tooltip: "Manage referral doctor commissions"
        },
        {
          label: "Unpaid",
          path: "/lab/finance#unpaid",
          tooltip: "Manage unpaid invoices "
        },

      ]
    },
    {
      label: "Lab Performance Stats",
      path: "/lab/lab-performance",
      icon: ClipboardList, // or BarChart3 for a chart icon
      permission: "view_lab_analytics",
      tooltip: "View lab performance trends, test counts & revenue stats.",
      subItems: [
        {
          label: "Overview",
          path: "/lab/lab-performance#overview", // ✅ Direct to overview tab
          tooltip: "Performance overview and analytics"
        },
        {
          label: "Reference IDs",
          path: "/lab/lab-performance#reference-ids", // ✅ Direct to reference IDs tab
          tooltip: "Manage reference IDs and tracking"
        }
      ]
    },
    ...(inventoryEnabled ? [
      {
        label: "Track Inventory", path: "/lab/inventory", icon: Package,
        permission: "view_inventory", tooltip: "Manage Lab supplies & stock",
        subItems: [
          {
            label: "My Lab Items",
            path: "/lab/inventory#items", // ✅ Direct to items tab
            tooltip: "Manage inventory items and categories"
          },
          {
            label: "Lab Store",
            path: "/lab/inventory#stock", // ✅ Direct to stock tab
            tooltip: "View and manage stock batches"
          },
          {
            label: "Issued Items",
            path: "/lab/inventory#issued", // ✅ Direct to issued tab
            tooltip: "Track issued stock and corrections"
          },
          {
            label: "Lab Active Stock",
            path: "/lab/inventory#active", // ✅ Direct to active stock tab
            tooltip: "Manage active stock and approvals"
          }
        ]

      },
    ] : []),
    {
      label: "Doctor Panel", path: "/lab/doctor-referrals", icon: Stethoscope,
      permission: "view_doctor_referrals", tooltip: "Manage partner doctors and their shares."
    },
    {
      label: "Manage  Lab Tests", path: "/lab/test-creation", icon: FlaskConical,
      permission: "view_tests_catalog", tooltip: "Manage lab tests, ranges, and pricing.",
      subItems: [
        {
          label: "My Lab Tests",
          path: "/lab/test-creation#lab", // ✅ Direct to lab tests tab
          tooltip: "Manage and edit tests created by your own lab"
        },
        {
          label: "LabFlow Test Library",
          path: "/lab/test-creation#global", // ✅ Direct to global tests tab
          tooltip: "Explore the global LabFlow test library"
        }
      ]
    },

    {
      label: "Manage Staff",
      path: "/lab/user-management",
      icon: Users,
      permission: "view_users",
      tooltip: "Manage Staff Accounts & Roles",
      // ✅ Staff management ke sub-items
      subItems: [
        {
          label: "Staff Accounts",
          path: "/lab/user-management#users",
          description: "Manage staff members and accounts"
        },
        {
          label: "Roles & Permissions",
          path: "/lab/user-management#roles",
          description: "Configure user roles and access"
        },

      ]
    },

    {
      label: "Lab Settings",
      path: "/lab/settings",
      icon: Settings,
      permission: "view_settings",
      tooltip: "Update lab profile, branding, and system preferences.",
      // ✅ Settings ke sub-items
      subItems: [
        {
          label: "Lab Profile",
          path: "/lab/settings#profile",
          description: "Update lab name, logo, contact info",
          permission: "edit_lab_details",
        },
        {
          label: "Doctors",
          path: "/lab/settings#doctors",
          description: "Manage lab staff doctors",
          permission: "view_lab_staff_doctors",
        },
        {
          label: "System",
          path: "/lab/settings#system",
          description: "Configure lab preferences"
        },
        {
          permission: "payments_methods",
          label: "Payments & Cards",
          path: "/lab/settings#payments",
          description: "Setup payment options"
        },
        {
          permission: "view_letter_head",
          label: "Report Format",
          path: "/lab/settings#letterhead",
          description: "Setup report format"
        }
      ]
    }

    // { label: "Clinic Dashboard",path: "/clinic/dashboard",icon: Stethoscope,roles: ["manager", "owner"],  }

  ];
  return navItems;
}

//----------------------- Super/LabFlow Admin-----------------------------
// SUPERADMIN NAV ITEMS (Const)
export const superAdminNavItems = [
  { label: "Dashboard", path: "/labflow_admin/dashboard", icon: Home, permission: "super_admin_access" },
  { label: "Lab Management", path: "/labflow_admin/labs", icon: FlaskConical, permission: "super_admin_access" },
  { label: "User Management", path: "/labflow_admin/users", icon: Users, permission: "super_admin_access" },
  { label: "Billing", path: "/labflow_admin/billing", icon: DollarSign, permission: "super_admin_access" },
  { label: "Tests & Templates", path: "/labflow_admin/tests-templates", icon: Beaker, permission: "super_admin_access" },
  { label: "Referrals", path: "/labflow_admin/referrals", icon: ClipboardList, permission: "super_admin_access" },
  { label: "Audit Log", path: "/labflow_admin/audit-log", icon: ScrollText, permission: "super_admin_access" },
  { label: "Support", path: "/labflow_admin/support", icon: Bell, permission: "super_admin_access" },
  { label: "Settings", path: "/labflow_admin/settings", icon: Settings, permission: "super_admin_access" },
];