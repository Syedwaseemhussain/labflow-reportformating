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
        <div className="p-3 border rounded-md bg-gray-50 flex justify-between">
          <p className="font-medium">Net Profit</p>
          <p className="font-medium text-green-600">
            {formatCurrency(data.financialSummary.netProfit)}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
);
