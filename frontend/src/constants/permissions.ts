export const ALL_PERMISSIONS = [
  // Route-level
  "view_dashboard",
  "view_patients",
  "view_tests",
  "view_reports",
  "view_finance",
  "view_settings",
  "view_users",
  "view_referrals",

  // Action-level
  "add_patient",
  "edit_patient",
  "delete_patient",
  "add_test",
  "process_test",
  "edit_invoice",
  "generate_report",
  "assign_roles",
  "create_user",
  "update_user",
] as const;
