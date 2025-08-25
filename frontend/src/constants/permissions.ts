export const ALL_PERMISSIONS = [
  // Route-level (parent permissions)
  "view_dashboard",
  "view_tests_catalog",
  "view_patients",
  "view_sample_collections",
  "view_tests_results",
  "view_reports",
  "view_finance",
  "view_inventory",
  "view_doctor_referrals",
  "view_users_management",
  "view_settings",
  //"view_users",
  // "view_referrals",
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
  "check_transactions",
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
  "check_profile",

  "create_role",
  "update_role",
  "delete_role",

  // Inventory Item Actions
  "check_lab_items",
  "add_item",
  "edit_item",
  "delete_item",

  // Inventory Stock Actions
  "check_stocks",
  "add_stock",
  "edit_stock",
  "delete_stock",
  "issue_stock",
  "reorder_stock",

  // Inventory Active/Issue Actions
  "check_active_stock",
  "approve_stock_issue",
  "reject_stock_issue",
  "issue_fromstock",

  // Inventory Logs
  "check_log",
  "edit_issue",
  "check_stockconsumption",

  // Lab FLow Inventory
  "labflow_inventory",

  // Sample Collections
  "collect_samples",

] as const;
