import React, { useState, useEffect } from "react";
import { Box, Tabs, Tab, useTheme } from "@mui/material";
import { useLocation } from "react-router-dom";
import OverviewTab from '../Tabs/OverviewTab';
import ReferenceIdTab from '../Tabs/ReferenceIdTab';
import { IfHasPermission } from "@/components/secure/IfHasPermission";

const LabPerformanceStats: React.FC = () => {
  const location = useLocation();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState<"overview" | "reference-ids">("overview");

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

  const isDarkMode = theme.palette.mode === 'dark';

  return (
    <Box sx={{ width: "100%", mt: 2 }}>
      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ 
          borderBottom: 1, 
          borderColor: isDarkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)',
          '& .MuiTab-root': {
            color: isDarkMode ? '#9CA3AF' : '#6B7280',
            '&.Mui-selected': {
              color: isDarkMode ? '#60A5FA' : '#3B82F6',
            },
            '&:hover': {
              backgroundColor: isDarkMode ? 'rgba(96, 165, 250, 0.08)' : 'rgba(59, 130, 246, 0.04)',
            },
          },
          '& .MuiTabs-indicator': {
            backgroundColor: isDarkMode ? '#60A5FA' : '#3B82F6',
          },
        }}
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