import { ALL_PERMISSIONS } from "./permissions";

export const defaultRolePermissions: Record<string, string[]> = {
  receptionist: [
    "view_dashboard",
    "view_patients",
    "add_patient",
    "edit_patient",
    "view_reports",
    "edit_invoice",
  ],
  technician: [
    "view_dashboard",
    "view_tests",
    "process_test",
  ],
  manager: [
    "view_dashboard",
    "view_patients",
    "view_tests",
    "view_reports",
    "view_finance",
    "create_user",
    "update_user",
    "assign_roles",
  ],
  owner: [...ALL_PERMISSIONS], // full access
};
