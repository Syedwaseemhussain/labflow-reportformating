export const DEFAULT_ROLES = [
  {
    name: "Owner",
    permissions: [
      "view_dashboard",
      "view_patients", "add_patient", "edit_patient", "profile_patient",
      "view_tests_catalog", "add_test", "edit_test", "delete_test", "toggle_test_status","export_tests","custom_health_pack",
      "view_templates","templates","create_templates", "edit_templates",
      "view_sample_collections", "collect_samples",
      "view_tests_results", "process_test", "complete_test", "write_report",
      "view_reports", "share_report", "download_report", 'print_report',
      "view_finance", "edit_invoice", "check_transactions", "manage_pricing",
      "view_lab_analytics", "view_lab_referenceIds", "export_lab_referenceIds",
      "view_inventory", "check_lab_items", "add_item", "edit_item", "delete_item",
      "check_stock", "add_stock", "edit_stock", "delete_stock", "issue_stock", "reorder_stock",
      "check_active_stock", "approve_stock_issue", "reject_stock_issue", "issue_fromstock",
      "check_log", "edit_issue", "view_stockconsumption",
      "labflow_inventory",

      "view_settings",
      "edit_lab_details", "manage_system_preferences", "payments_methods","view_lab_staff_doctors", "view_letter_head",

      // ====== Fixes Here ======
      "view_users_management", // <-- true parent!
      "create_user", "update_user", "delete_user", "assign_roles",

      
      "view_doctor_referrals", // <-- correct!
      "add_referral", "edit_referral", "view_profile",
      "view_roles", "create_role", "update_role", "delete_role",
    ],
  },
];
