// src/components/DailySummaryReport/MetricCard.tsx
import React from "react";

export const MetricCard = ({ icon: Icon, title, value, subtitle, className = "" }) => (
  <div
    className={`bg-white rounded-lg p-4 shadow-sm border border-gray-100 hover:shadow-md transition-shadow ${className}`}
  >
    <div className="flex items-center justify-between mb-2">
      <Icon className="h-5 w-5 text-blue-600" />
      <span className="text-xs text-gray-500 font-medium">{title}</span>
    </div>
    <div className="text-lg font-bold text-gray-900">{value}</div>
    {subtitle && <div className="text-xs text-gray-600 mt-1">{subtitle}</div>}
  </div>
);
