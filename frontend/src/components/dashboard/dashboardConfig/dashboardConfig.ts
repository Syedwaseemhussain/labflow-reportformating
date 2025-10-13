// dashboardConfig.ts
export const DASHBOARD_CONFIG: Record<string, (string | string[])[]> = {
  owner: [
    [
      "totalTests",
      "totalearning",
      "actualcash",
      "pendingPayments",

    ],
    ["patients", "referralCommission"],
    "revenue",
    "inventoryStats:inventory",  // ✅ Inventory check
    [
      "criticalAlerts:inventory",      // ✅ Inventory check
      "inventoryQuickStats:inventory", // ✅ Inventory check  
      "topConsumedItems:inventory",    // ✅ Inventory check
    ],
    [
      "topTests",
      "financialSummary",
    ],


  ],
  receptionist: ["patients", "todayRegistrations", "quickLinks"],
  technician: ["pendingTests", "todaySamples", "inventoryQuickStats:inventory" ],
  labDoctor: ["pendingReports", "myAssignedTests", "attachments"],
  finance: ["revenue", "unpaidInvoices", "financialSummary"],
  manager: [
    "staffOverview",
    "inventoryAlerts:inventory",
    "reportsOverview",
    "criticalAlerts:inventory",
   "inventoryQuickStats:inventory" ,
    "topConsumedItems:inventory",
  ],
  commissionDoctor: ["referrals", "commissionSummary", "paymentHistory"],
};
