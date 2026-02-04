export const ALL_PERMISSIONS = [
  "view_dashboard",

  "view_patients",
  "add_patient",
  "edit_patient",
  "profile_patient",

  "view_tests_catalog",
  "add_test",
  "edit_test",
  "delete_test",
  "toggle_test_status",
  "export_tests",

  "view_templates",
  "create_templates",
  "edit_templates",

  "custom_health_pack",
  "add_health_pack",
  "edit_health_pack",
  "toggle_health_pack",
  "delete_health_pack",

  "view_sample_collections",
  "collect_samples",

  "view_tests_results",
  "process_test",
  "complete_test",
  "write_report",

  "view_reports",
  "share_report",
  "download_report",
  "print_report",

  "view_finance",
  "view_financial_overview",
  "edit_invoice",
  "check_transactions",
  "manage_pricing",
  "view_income",
  "view_expenses",
  "add_expenses",
  "view_unpaid",
  "view_commissions",
  "export_finance",

  "view_lab_analytics",
  "view_test_stats",
  "export_test_stats",
  "view_lab_referenceIds",
  "export_lab_referenceIds",

  "view_inventory",
  "check_lab_items",
  "add_item",
  "edit_item",
  "delete_item",

  "check_stock",
  "add_stock",
  "edit_stock",
  "delete_stock",
  "issue_stock",
  "reorder_stock",

  "check_active_stock",
  "approve_stock_issue",
  "reject_stock_issue",
  "issue_fromstock",

  "check_log",
  "edit_issue",
  "view_stockconsumption",

  "labflow_inventory",

  "view_settings",
  "edit_lab_details",
  "manage_system_preferences",
  "payments_methods", "add_payments_methods", "toggle_payments_methods",
  'view_cards', 'add_cards', 'edit_cards', 'toggle_cards',
  "view_lab_staff_doctors",
  "view_letter_head",

  "view_users_management",
  "view_users",
  "create_user",
  "update_user",
  "delete_user",
  "assign_roles",

  "view_doctor_referrals",
  "add_referral",
  "edit_referral",
  "view_profile",
  
  "view_lab_staff_doctors",
  "add_staff_doctor",
  "edit_staff_doctor",
  "delete_staff_doctor",
  "toggle_staff_doctor",


  "view_roles",
  "create_role",
  "update_role",
  "delete_role",
] as const;

export type Permission = typeof ALL_PERMISSIONS[number];


//------------------- Permission hierarchy - defines parent-child relationships ----------------------

export const PERMISSION_HIERARCHY: Record<string, string[]> = {
  view_patients: ['add_patient', 'edit_patient', 'profile_patient'],
  view_tests_catalog: ['add_test', 'edit_test', 'delete_test', 'toggle_test_status'],
  view_sample_collections: ['collect_samples'],
  view_tests_results: ['process_test', 'complete_test', 'write_report'],
  view_reports: ['share_report', 'download_report', 'print_report'],
  view_finance: ["view_income", "view_financial_overview", "view_expenses", "add_expenses", "view_unpaid", "view_commissions", 'edit_invoice', 'check_transactions', 'manage_pricing'],
  view_inventory: [
    'check_lab_items', 'add_item', 'edit_item', 'delete_item',
    'check_stock', 'add_stock', 'edit_stock', 'delete_stock', 'issue_stock', 'reorder_stock',
    'check_active_stock', 'approve_stock_issue', 'reject_stock_issue', 'issue_fromstock',
    'check_log', 'edit_issue', 'check_stockconsumption',
    'labflow_inventory'
  ],
  view_settings: ['edit_lab_details', 'manage_system_preferences',
    'payments_methods', 'add_payments_methods', 'toggle_payments_methods',
    'view_cards', 'add_cards', 'edit_cards', 'toggle_cards',
    'view_lab_staff_doctors',
    'view_letter_head'],
  view_users_management: ['view_users', 'create_user', 'update_user', 'delete_user', 'assign_roles'],
  view_doctor_referrals: ['add_referral', 'edit_referral', 'view_profile'],
  view_lab_staff_doctors: ['add_staff_doctor', 'edit_staff_doctor', 'delete_staff_doctor', 'toggle_staff_doctor'],
  view_roles: ['create_role', 'update_role', 'delete_role'],
  view_lab_analytics: ['view_test_stats', 'export_test_stats', 'view_lab_referenceIds', 'export_lab_referenceIds'],
};


//------------------------------Permission for default Role----------------------

export const DEFAULT_ROLES = [
  {
    name: "Owner",
    permissions: [...ALL_PERMISSIONS],
  },
];