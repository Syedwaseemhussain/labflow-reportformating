import React, { useState } from "react";
import { Box, Tabs, Tab } from "@mui/material";
import OverviewTab from '../Tabs/OverviewTab';
import ReferenceIdTab from '../Tabs/ReferenceIdTab';

const LabPerformanceStats: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (_: any, newValue: number) => {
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
        <Tab label="Overview" />
        <Tab label="Reference IDs" />
      </Tabs>

      <Box sx={{ mt: 3 }}>
        {activeTab === 0 && <OverviewTab />}
        {activeTab === 1 && <ReferenceIdTab />}
      </Box>
    </Box>
  );
};

export default LabPerformanceStats;
