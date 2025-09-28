// dashboardConfig.ts
export const DASHBOARD_CONFIG: Record<string, (string | string[])[]> = {
  owner: [
    [
      "totalTests",
      "totalRevenue",
      "patients",
      "pendingPayments",
    ],
    ["referralCommission"],
    "revenue",
    "inventoryStats",
    [      
      "criticalAlerts",
      "inventoryQuickStats",
      "topConsumedItems",
    ],
    [
      "topTests",
      "financialSummary",
    ],

    
  ],
  receptionist: ["patients", "todayRegistrations", "quickLinks"],
  technician: ["pendingTests", "todaySamples", "inventoryQuickStats"],
  labDoctor: ["pendingReports", "myAssignedTests", "attachments"],
  finance: ["revenue", "unpaidInvoices", "financialSummary"],
  manager: [
    "staffOverview",
    "inventoryAlerts",
    "reportsOverview",
    "criticalAlerts",
    "inventoryQuickStats",
    "topConsumedItems",
  ],
  commissionDoctor: ["referrals", "commissionSummary", "paymentHistory"],
};
