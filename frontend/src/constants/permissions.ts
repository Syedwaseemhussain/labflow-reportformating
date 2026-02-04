export const getAllPermissions = (inventoryEnabled: boolean = false) => {
  const basePermissions = [
    // Route-level (parent permissions)
    "view_dashboard",
    "view_tests_catalog",
    "view_templates",
    "view_patients",
    "view_sample_collections",
    "view_tests_results",
    "view_reports",
    "view_finance",
    "view_doctor_referrals",
    "view_settings",
    "view_users_management",
    "view_roles",
    "view_lab_analytics",


    // Action-level (children)
    "add_patient",
    "edit_patient",
    "profile_patient",

    "add_test",
    "edit_test",
    "delete_test",
    "toggle_test_status",
    "export_tests",

    "templates",
    "create_templates",
    "edit_templates",

    "custom_health_pack",

    "process_test",
    "complete_test",
    "write_report",

    "share_report",
    "download_report",
    'print_report',

    "edit_invoice",
    "check_transactions",
    "manage_pricing",

    "edit_lab_details",
    "manage_system_preferences",
    "payments_methods",
    "view_lab_staff_doctors",
    "view_letter_head",

    "view_users",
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

    // Sample Collections
    "view_sample_collections",
    "collect_samples",

    "view_lab_referenceIds",
    "export_lab_referenceIds"
  ];

  const inventoryPermissions = [
    // Inventory permissions - ONLY if enabled
    "view_inventory",

    // Inventory Item Actions
    "check_lab_items",
    "add_item",
    "edit_item",
    "delete_item",

    // Inventory Stock Actions
    "check_stock",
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

    // LabFlow Inventory
    "labflow_inventory",
  ];

  return [
    ...basePermissions,
    ...(inventoryEnabled ? inventoryPermissions : [])
  ];
};