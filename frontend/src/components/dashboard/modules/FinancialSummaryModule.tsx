import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const FinancialSummaryModule = ({ data, formatCurrency }) => (
  <Card>
    <CardHeader>
      <CardTitle>Financial Summary</CardTitle>
      <CardDescription>Monthly breakdown</CardDescription>
    </CardHeader>
    <CardContent>
      <div className="space-y-4 ">
        <div className="p-3 border rounded-md flex justify-between">
          <p className="font-medium">Total Revenue</p>
          <p className="font-medium text-lab-blue">
            {formatCurrency(data.financialSummary.totalRevenue)}
          </p>
        </div>
        <div className="p-3 border rounded-md flex justify-between">
          <p className="font-medium">Operational Costs</p>
          <p className="font-medium text-red-500">
            {formatCurrency(data.financialSummary.operationalCosts)}
          </p>
        </div>
        <div className="p-3 border rounded-md flex justify-between">
          <p className="font-medium">Staff Salaries</p>
          <p className="font-medium text-red-500">
            {formatCurrency(data.financialSummary.staffSalaries)}
          </p>
        </div>
        <div className="p-3 border rounded-md flex justify-between">
          <p className="font-medium">Dr Commission</p>
          <p className="font-medium text-red-500">
            {formatCurrency(data.financialSummary.doctorCommission)}
          </p>
        </div>
        <div className="p-3 border rounded-md flex justify-between">
          <p className="font-medium">Unpaid Amount</p>
          <p className="font-medium text-red-500">
            {formatCurrency(data.financialSummary.unpaidAmount)}
          </p>
        </div>
        <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50 flex justify-between items-center border-gray-200 dark:border-gray-700 hover:shadow-sm transition-shadow">
          <p className="font-medium text-gray-900 dark:text-gray-100">Net Profit</p>
          <p className="font-bold text-green-600 dark:text-green-400 text-lg">
            {formatCurrency(data.financialSummary.netProfit)}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
);
