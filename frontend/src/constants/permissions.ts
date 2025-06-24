export const ALL_PERMISSIONS = [
  // Route-level (parent permissions)
  "view_dashboard",

  "view_patients",
  "view_tests_catalog",
  "view_tests_results",
  "view_reports",
  "view_finance",
  "view_settings",
  "view_users",
  "view_referrals",
  "view_roles",

  // Action-level (children)
  "add_patient",
  "edit_patient",
  "profile_patient",

  "add_test",
  "edit_test",
  "delete_test",
  "toggle_test_status",

  "process_test",
  "complete_test",
  "write_report",

  "share_report",
  "download_report",

  "edit_invoice",
  "view_transactions",
  "manage_pricing",

  "edit_lab_details",
  "manage_system_preferences",
  "payments_methods",

  "create_user",
  "update_user",
  "delete_user",
  "assign_roles",

  "add_referral",
  "edit_referral",
  "view_profile",

  "create_role",
   "update_role",
    "delete_role",
] as const;
