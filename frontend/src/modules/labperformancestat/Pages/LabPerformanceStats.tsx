import React, { useState, useEffect } from "react";
import { Box, Tabs, Tab } from "@mui/material";
import { useLocation } from "react-router-dom";
import OverviewTab from '../Tabs/OverviewTab';
import ReferenceIdTab from '../Tabs/ReferenceIdTab';

const LabPerformanceStats: React.FC = () => {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"overview" | "reference-ids">("overview");

  // ✅ URL hash se tab detect karein
  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash === 'reference-ids') {
      setActiveTab('reference-ids');
    } else {
      setActiveTab('overview');
    }
  }, [location.hash]);

  const handleTabChange = (_: any, newValue: "overview" | "reference-ids") => {
    setActiveTab(newValue);
  };

  return (
    <Box sx={{ width: "100%", mt: 2 }}>
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="overview" label="Overview" />
        <Tab value="reference-ids" label="Reference IDs" />
      </Tabs>

      <Box sx={{ mt: 3 }}>
        {activeTab === "overview" && <OverviewTab />}
        {activeTab === "reference-ids" && <ReferenceIdTab />}
      </Box>
    </Box>
  );
};

export default LabPerformanceStats;