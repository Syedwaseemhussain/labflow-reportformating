export const DEFAULT_ROLES = [
  {
    name: "Owner",
    permissions: [
      "view_dashboard",
      "view_patients", "add_patient", "edit_patient", "profile_patient",
      "view_tests_catalog", "add_test", "edit_test", "delete_test", "toggle_test_status",
      "view_tests_results", "process_test", "complete_test", "write_report",
      "view_reports", "share_report", "download_report",
      "view_finance", "view_income", "view_expenses", "view_commissions", "view_unpaid",
      "view_inventory", "add_inventory","edit_inventory","delete_inventory","issue_inventory","view_inventory_logs",
      "edit_invoice", "view_transactions", "manage_pricing",
      "view_settings", "edit_lab_details", "manage_system_preferences","payments_methods",
      "view_users", "create_user", "update_user", "delete_user", "assign_roles",
      "view_referrals", "add_referral", "edit_referral", "view_profile",
       "view_roles",    "create_role", "update_role", "delete_role",
    ],
  },

];
