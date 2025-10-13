import { useState } from "react";
import dayjs from "dayjs";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useOwnerDashboard } from "@/hooks/useOwnerDashboard";
import { useInventoryStats } from "@/hooks/useInventoryStats";
import { useLabBranding } from "@/hooks/useLabBranding";
import { getUtcRangeForPeriod } from "@/lib/dateRanges";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";

import { DASHBOARD_CONFIG } from "./dashboardConfig/dashboardConfig";
import { MODULE_MAP } from "./dashboardConfig/moduleMap";

export function Dashboard() {
  const { user } = useAuth();
  const role = user?.role?.name?.toLowerCase() || "owner";

  const { formatCurrency, inventoryEnabled } = useLabFormat();
  const { timezone: labTimezone = "Asia/Karachi" } = useLabBranding();
  

  // Date filter state
  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(
    dayjs().subtract(6, "day").format("YYYY-MM-DD")
  );
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const { startUTC, endUTC } = getUtcRangeForPeriod(
    rangeOption,
    startDate,
    endDate,
    labTimezone
  );

  // Dashboard data
  const { data, loading } = useOwnerDashboard(startUTC, endUTC);
  const { data: inventoryData } = useInventoryStats(startUTC, endUTC);

  if (loading || !data)
    return <p className="text-muted">Loading dashboard...</p>;

  // Period label
  const selectedPeriod =
    {
      today: "today",
      yesterday: "yesterday",
      "7days": "this week",
      thisMonth: "this month",
      lastMonth: "last month",
      custom: "custom range",
    }[rangeOption] || "period";

  // ✅ Filter modules based on inventory settings
  const shouldShowModule = (moduleConfig: string) => {
    const [moduleId, condition] = moduleConfig.split(':');
    
    // Agar koi condition nahi hai, always show karein
    if (!condition) return true;
    
    // Inventory condition check
    if (condition === 'inventory') {
      return inventoryEnabled === true;
    }
    
    return true;
  };

  // ✅ Get filtered modules based on role and inventory settings
  const allowedModules = (DASHBOARD_CONFIG[role] || []).map(moduleOrArray => {
    if (Array.isArray(moduleOrArray)) {
      // Nested array - filter each module
      return moduleOrArray.filter(moduleConfig => 
        shouldShowModule(moduleConfig)
      );
    } else {
      // Single module - check condition
      return shouldShowModule(moduleOrArray) ? moduleOrArray : null;
    }
  }).filter(moduleOrArray => 
    moduleOrArray !== null && 
    (Array.isArray(moduleOrArray) ? moduleOrArray.length > 0 : true)
  );

  //console.log("Filtered Modules:", allowedModules);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <h1 className="font-bold text-3xl">
          Welcome{user?.name ? `, ${user.name}` : ""}!
        </h1>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <DateRangeFilterBar
            rangeOption={rangeOption}
            setRangeOption={setRangeOption}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            labTimezone={labTimezone}
          />
        </div>
      </div>

      {/* Render modules dynamically */}
      <div className="space-y-6">
        {allowedModules.map((keyOrGroup) => {
          if (Array.isArray(keyOrGroup)) {
            const groupLength = keyOrGroup.length;

            return (
              <div
                key={keyOrGroup.join("-")}
                className={`grid gap-6
                  ${groupLength === 5 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-5" : ""}
                  ${groupLength === 4 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : ""}
                  ${groupLength === 3 ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : ""}
                  ${groupLength === 2 ? "grid-cols-1 sm:grid-cols-2" : ""}
                  ${groupLength === 1 ? "grid-cols-1" : ""}
                `}
              >
                {keyOrGroup.map((key) => {
                  const cleanKey = key.split(':')[0]; // Remove condition part
                  const Component = MODULE_MAP[cleanKey];
                  return Component ? (
                    <Component
                      key={key}
                      data={data}
                      inventoryData={inventoryData}
                      formatCurrency={formatCurrency}
                      selectedPeriod={selectedPeriod}
                    />
                  ) : null;
                })}
              </div>
            );
          }

          // ✅ Normal single module (full width row)
          const cleanKey = keyOrGroup.split(':')[0]; // Remove condition part
          const Component = MODULE_MAP[cleanKey];
          return Component ? (
            <div key={keyOrGroup} className="w-full">
              <Component
                data={data}
                inventoryData={inventoryData}
                formatCurrency={formatCurrency}
                selectedPeriod={selectedPeriod}
                startDate={startUTC}
                endDate={endUTC}
                timezone={labTimezone}
              />
            </div>
          ) : null;
        })}
      </div>
    </div>
  );
}