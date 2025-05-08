export class Stat {
  value: number;
  trend: number;
}

export class DepartmentStat {
  name: string;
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
  totalTests: Stat;
  revenue: Stat;
  activePatients: Stat;
  avgTestCost: Stat;
  departmentStats: DepartmentStat[];
  financialSummary: FinancialSummary;
}
