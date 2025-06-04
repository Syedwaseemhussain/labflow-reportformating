import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface Test {
  _id: string;
  testName: string;
  testCategory: string;
  testType?: string;
  domain?: string;
  price: number;
  timeRequired?: string;
  isActive?: boolean;
  parameters?: {
    name: string;
    unit: string;
    normalRange: string;
  }[];
}

interface UseTestOptionsResult {
  loading: boolean;
  testTypes: string[];
  testCategories: Record<string, string[]>;
  testNames: Record<string, Test[]>;
  testDetailsMap: Record<string, Test>;
}

export function useTestOptions(): UseTestOptionsResult {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [testData, setTestData] = useState<UseTestOptionsResult>({
    loading: false,
    testTypes: [],
    testCategories: {},
    testNames: {},
    testDetailsMap: {},
  });

  useEffect(() => {
    if (!token || !user?.labId) return;

    const fetchTestSettings = async () => {
      try {
        setLoading(true);

        // Step 1: Get lab settings (departments)
        const labProfileRes = await apiClient.get("/lab/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const departments: string[] = labProfileRes.data?.departments || [];

        // Step 2: Get active lab tests
        const testsRes = await apiClient.get("/lab-tests", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const labTests: Test[] = testsRes.data?.filter((t: Test) => t.isActive) || [];

        const testCategories: Record<string, Set<string>> = {};
        const testNamesByType: Record<string, Test[]> = {};
        const testDetailsMap: Record<string, Test> = {};

        labTests.forEach((test) => {
          const type = test.testType || test.domain || "Uncategorized";
          const category = test.testCategory || "General";

          if (!testCategories[type]) testCategories[type] = new Set();
          testCategories[type].add(category);

          if (!testNamesByType[type]) testNamesByType[type] = [];
          testNamesByType[type].push(test);

          testDetailsMap[test.testName] = test;
        });

        setTestData({
          loading: false,
          testTypes: departments,
          testCategories: Object.fromEntries(
            Object.entries(testCategories).map(([k, v]) => [k, Array.from(v)])
          ),
          testNames: testNamesByType,
          testDetailsMap,
        });
      } catch (err) {
        //console.error("❌ useTestOptions: Error loading test data", err);
        setTestData({
          loading: false,
          testTypes: [],
          testCategories: {},
          testNames: {},
          testDetailsMap: {},
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTestSettings();
  }, [token, user?.labId]);

  return testData;
}
