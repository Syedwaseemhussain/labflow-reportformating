// src/components/dashboard/dashboardConfig/moduleMap.ts
import { RevenueModule } from "../modules/RevenueModule";
import { TotalRevenueModule } from "../modules/TotalRevenueModule";
import { TotalTestsModule } from "../modules/TotalTestsModule";
import { PatientsModule } from "../modules/PatientsModule";
import { AvgTestCostModule } from "../modules/AvgTestCostModule";
import { InventoryStatsModule } from "../modules/InventoryStatsModule";
//import { RevenueChartModule } from "../modules/RevenueChartModule";
import { TopTestsModule } from "../modules/TopTestsModule";
import { FinancialSummaryModule } from "../modules/FinancialSummaryModule";
import { CriticalAlertsModule } from "../modules/CriticalAlertsModule";
import { TopConsumedItemsModule } from "../modules/TopConsumedItemsModule";
import {TotalEarningModule} from "../modules/TotalEarningModule";


// reception
import { TodayRegistrationsModule } from "../modules/TodayRegistrationsModule";
import { QuickLinksModule } from "../modules/QuickLinksModule";

// technician
import { PendingTestsModule } from "../modules/PendingTestsModule";
import { TodaySamplesModule } from "../modules/TodaySamplesModule";
import { InventoryQuickStatsModule } from "../modules/InventoryQuickStatsModule";

// lab doctor
import { PendingReportsModule } from "../modules/PendingReportsModule";
import { MyAssignedTestsModule } from "../modules/MyAssignedTestsModule";
import { AttachmentsModule } from "../modules/AttachmentsModule";

// finance
import { UnpaidInvoicesModule } from "../modules/UnpaidInvoicesModule";

// manager
import { StaffOverviewModule } from "../modules/StaffOverviewModule";
import { InventoryAlertsModule } from "../modules/InventoryAlertsModule";
import { ReportsOverviewModule } from "../modules/ReportsOverviewModule";

// commission doctor
import { ReferralsModule } from "../modules/ReferralsModule";
import { CommissionSummaryModule } from "../modules/CommissionSummaryModule";
import { PaymentHistoryModule } from "../modules/PaymentHistoryModule";

import { PendingPaymentsModule } from "../modules/PendingPaymentsModule";
import { ReferralCommissionModule } from "../modules/ReferralCommissionModule";

export const MODULE_MAP: Record<string, React.FC<any>> = {
  totalearning: TotalEarningModule,
  actualcash: TotalRevenueModule,
  totalTests: TotalTestsModule,
  revenue: RevenueModule,
  patients: PatientsModule,
  avgTestCost: AvgTestCostModule,
  inventoryStats: InventoryStatsModule,
  //revenueChart: RevenueChartModule,
  topTests: TopTestsModule,
  financialSummary: FinancialSummaryModule,
  pendingPayments: PendingPaymentsModule,       
  referralCommission: ReferralCommissionModule, 

  todayRegistrations: TodayRegistrationsModule,
  quickLinks: QuickLinksModule,

  pendingTests: PendingTestsModule,
  todaySamples: TodaySamplesModule,
  inventoryQuickStats: InventoryQuickStatsModule,
  criticalAlerts: CriticalAlertsModule,
  topConsumedItems: TopConsumedItemsModule,

  pendingReports: PendingReportsModule,
  myAssignedTests: MyAssignedTestsModule,
  attachments: AttachmentsModule,

  unpaidInvoices: UnpaidInvoicesModule,

  staffOverview: StaffOverviewModule,
  inventoryAlerts: InventoryAlertsModule,
  reportsOverview: ReportsOverviewModule,

  referrals: ReferralsModule,
  commissionSummary: CommissionSummaryModule,
  paymentHistory: PaymentHistoryModule,
};
