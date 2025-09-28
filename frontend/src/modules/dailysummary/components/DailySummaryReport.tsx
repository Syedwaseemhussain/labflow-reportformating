// src/components/DailySummaryReport/DailySummaryReport.tsx
import React from "react";
import {
  TestTube,
  DollarSign,
  Users,
  AlertTriangle,
  Trophy,
  Bell,
  TrendingUp,
  Calendar,
  Phone,
  Globe,
  TrendingDown,
  Package,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useSummary } from "../hooks/useSummary";
import { MetricCard } from "./MetricCard";
import { ChartBar } from "./ChartBar";
import { useLabBranding } from "@/hooks/useLabBranding";


const DailySummaryReport: React.FC = () => {
  const { user } = useAuth();
  const labId = user?.labId; // ✅ labId JWT se milega
  const { formatCurrency, formatDateTime } = useLabFormat();
  const { branding } = useLabBranding();

  // ✅ hook call
  const { data: summary, isLoading, error } = useSummary(labId);

  if (isLoading) return <div className="p-6">Loading daily summary...</div>;
  if (error) return <div className="p-6 text-red-600">Failed to load summary</div>;
  if (!summary) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto bg-white shadow-lg rounded-lg overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
          <div className="flex justify-between items-center">
            {/* ✅ Left: Logo + Name */}
            <div className="flex items-center space-x-3">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={branding.name}
                  className="h-10 w-10 object-contain bg-white rounded-full p-1"
                />
              ) : (
                <TestTube className="h-8 w-8" />
              )}
              <div>
                <h1 className="text-2xl font-bold">{branding.name || "LabFlow"}</h1>
                <p className="text-blue-100 text-sm">{branding.tagline || "Diagnostic Management System"}</p>
                <p className="text-blue-100 text-sm">{branding.address }</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center space-x-2 mb-1">
                <Calendar className="h-4 w-4" />
                <span className="text-sm font-medium">
                  Daily Summary Report
                </span>
              </div>
              <div className="text-blue-100 text-sm">
                {formatDateTime(summary.date)}
              </div>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="p-6">
          {/* First row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <MetricCard
              icon={TestTube}
              title="TOTAL TESTS"
              value={summary.metrics.totalTests}
            />
            <MetricCard
              icon={DollarSign}
              title="REVENUE"
              value={formatCurrency(summary.metrics.revenue)}
            />
            <MetricCard
              icon={Users}
              title="NEW PATIENTS"
              value={summary.metrics.newPatients}
              subtitle={`${summary.metrics.activePatients} active`}
            />
            <MetricCard
              icon={AlertTriangle}
              title="PENDING PAYMENTS"
              value={formatCurrency(summary.metrics.pendingPayments)}
              className="border-orange-200 bg-orange-50"
            />
          </div>

          {/* Second row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <MetricCard
              icon={TrendingDown}
              title="EXPENSES"
              value={formatCurrency(summary.metrics.expenses)}
              className="border-red-200 bg-red-50"
            />
            <MetricCard
              icon={Package}
              title="INVENTORY USED"
              value={formatCurrency(summary.metrics.inventoryConsumption)}
            />
            <MetricCard
              icon={AlertTriangle}
              title="LOW STOCK ALERTS"
              value={summary.metrics.criticalAlerts}
              subtitle="items need reorder"
              className="border-yellow-200 bg-yellow-50"
            />
            <MetricCard
              icon={UserCheck}
              title="DR COMMISSION"
              value={formatCurrency(summary.metrics.doctorCommission)}
              className="border-purple-200 bg-purple-50"
            />
          </div>

          {/* Top Test & Alerts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <MetricCard
              icon={Trophy}
              title="TOP TEST TODAY"
              value={summary.metrics.topTest}
              className="md:col-span-2"
            />
            <MetricCard
              icon={Bell}
              title="CRITICAL ALERTS"
              value={summary.metrics.criticalAlerts}
              className="border-red-200 bg-red-50"
            />
          </div>

          {/* Net Profit */}
          <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-6 mb-6 border border-green-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <TrendingUp className="h-8 w-8 text-green-600" />
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Today's Cash
                  </h3>
                  <p className="text-sm text-gray-600">
                    Today's earnings after expenses
                  </p>
                </div>
              </div>
              <div className="text-3xl font-bold text-green-600">
                {formatCurrency(summary.metrics.netProfit)}
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top 5 Tests */}
            <div className="bg-white rounded-lg p-4 border border-gray-100">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center">
                <TestTube className="h-4 w-4 mr-2 text-blue-600" />
                Top 5 Tests Today
              </h4>
              {summary.topTests.map((test, index) => (
                <ChartBar
                  key={test.name}
                  label={test.name}
                  value={test.count}
                  maxValue={summary.topTests[0].count}
                  color={index === 0 ? "bg-blue-600" : "bg-blue-400"}
                />
              ))}
            </div>

            {/* Payment Status */}
            <div className="bg-white rounded-lg p-4 border border-gray-100">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center">
                <DollarSign className="h-4 w-4 mr-2 text-blue-600" />
                Payment Status
              </h4>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-sm font-medium text-green-800">
                    Paid
                  </span>
                  <span className="font-bold text-green-600">
                    {formatCurrency(summary.paymentStatus.paid)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                  <span className="text-sm font-medium text-orange-800">
                    Pending
                  </span>
                  <span className="font-bold text-orange-600">
                    {formatCurrency(summary.paymentStatus.pending)}
                  </span>
                </div>
                <div className="pt-2 border-t border-gray-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">
                      Total
                    </span>
                    <span className="font-bold text-gray-900">
                      {formatCurrency(summary.paymentStatus.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Low Stock Items */}
          <div className="bg-white rounded-lg p-4 border border-gray-100 mt-6">
            <h4 className="font-semibold text-gray-800 mb-4 flex items-center">
              <Package className="h-4 w-4 mr-2 text-blue-600" />
              Low Stock Items
            </h4>
            <div className="space-y-2">
              {summary.lowStockItems.map((item) => (
                <div key={item.name} className="flex justify-between text-sm">
                  <span>{item.name}</span>
                  <span className="text-red-600 font-medium">
                    {item.quantity} / {item.minLevel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <TestTube className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-gray-700">
                Powered by LabFlow³⁶⁰
              </span>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <Globe className="h-4 w-4" />
                <span>www.labflow.nurrix.com</span>
              </div>
              <div className="flex items-center space-x-1">
                <Phone className="h-4 w-4" />
                <span>+92 (345) 436-9532</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailySummaryReport;
