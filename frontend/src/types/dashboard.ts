// src/types/dashboard.ts
export type StatWithTrend = {
  value: number;
  difference: number;
  trend: number;
};

export type DepartmentStat = {
  testName: string;
  count: number;
  revenue: number;
};

export interface OwnerDashboard {
  totalTests: StatWithTrend;
  revenue: StatWithTrend;
  activePatients: StatWithTrend;
  // avgTestCost?: StatWithTrend; // backend se abhi comment, isliye optional
  pendingPayments: StatWithTrend;
  referralCommission: StatWithTrend;
  departmentStats: DepartmentStat[];
  financialSummary: {
    totalRevenue: number;
    operationalCosts: number;
    staffSalaries: number;
    doctorCommission: number;
    unpaidAmount: number;
    netProfit: number;
  };
}
