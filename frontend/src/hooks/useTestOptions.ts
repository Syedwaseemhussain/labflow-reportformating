import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface Test {
  _id: string;
  testName: string;
  testCategory: string;
  testType?: string;     // some might have this
  domain?: string;       // fallback for older tests
  price: number;
  timeRequired?: string;
  parameters?: {
    name: string;
    unit: string;
    normalRange: string;
  }[];
}

export function useTestOptions() {
  const { token, user } = useAuth();
  const [testTypes, setTestTypes] = useState<string[]>([]);
  const [testNames, setTestNames] = useState<Record<string, string[]>>({});
  const [testDetailsMap, setTestDetailsMap] = useState<Record<string, Test>>({});

  useEffect(() => {
    if (!token || !user?.labId) return;

    const fetchLabTests = async () => {
      try {
        const res = await apiClient.get("/lab-tests", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const labTests: Test[] = (res.data ?? []).filter(t => t.isActive);

        const testNamesMap: Record<string, string[]> = {};
        const detailsMap: Record<string, Test> = {};

        labTests.forEach((test) => {
          const type = test.testType || test.domain;
          if (!type) return;

          if (!testNamesMap[type]) {
            testNamesMap[type] = [];
          }

          if (!testNamesMap[type].includes(test.testName)) {
            testNamesMap[type].push(test.testName);
          }

          detailsMap[test.testName] = test;
        });

        setTestTypes(Object.keys(testNamesMap));
        setTestNames(testNamesMap);
        setTestDetailsMap(detailsMap);
      } catch (error) {
        console.error("❌ Failed to load lab tests:", error);
      }
    };

    fetchLabTests();
  }, [token, user?.labId]);

  return { testTypes, testNames, testDetailsMap };
}
