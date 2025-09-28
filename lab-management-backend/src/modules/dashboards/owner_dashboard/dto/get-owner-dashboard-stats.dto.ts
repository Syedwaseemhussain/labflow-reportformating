export class Stat {
  value: number;
  trend: number;
}

export type StatWithTrend = {
  value: number;        // current period value
  difference: number;   // current - previous
  trend: number;        // % change vs previous (can be negative)
};

export class DepartmentStat {
  testName: string;
  count: number;
  revenue: number;
}

export class FinancialSummary {
  totalRevenue: number;
  operationalCosts: number;
  staffSalaries: number;
  doctorCommission: number;
  unpaidAmount: number;
  netProfit: number;
}



export class OwnerDashboardStatsDto {
  totalTests: StatWithTrend;
  revenue: StatWithTrend;
  activePatients: StatWithTrend;
  //avgTestCost: StatWithTrend;
  departmentStats: DepartmentStat[];
  pendingPayments: StatWithTrend;
  referralCommission: StatWithTrend;
  financialSummary: FinancialSummary;

}
