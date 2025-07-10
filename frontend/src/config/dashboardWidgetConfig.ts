// src/config/dashboardWidgetConfig.ts
export const dashboardWidgetConfig = {
  manager: [
    {
      type: "stat",
      key: "totalTests",
      title: "Total Tests",
      icon: "Activity",
      api: "/api/analytics/tests",
      requiredPermission: "view_tests",
    },
    {
      type: "stat",
      key: "pendingReports",
      title: "Pending Reports",
      icon: "TrendingUp",
      api: "/api/analytics/pending-reports",
      requiredPermission: "view_reports",
    },
  ],
  technician: [
    {
      type: "stat",
      key: "samplesCollected",
      title: "Samples Collected",
      icon: "Users",
      api: "/api/analytics/samples-collected",
      requiredPermission: "view_samples",
    },
  ],
  receptionist: [
    {
      type: "stat",
      key: "patientsRegistered",
      title: "Patients Registered",
      icon: "DollarSign",
      api: "/api/analytics/patients-registered",
      requiredPermission: "view_patients",
    },
  ],
  // Add more roles as needed
};
