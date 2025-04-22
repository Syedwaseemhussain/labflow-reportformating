import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface TestDetails {
  _id: string;
  price: number;
  timeRequired: string;
}

export function useTestOptions() {
  const [testTypes, setTestTypes] = useState<string[]>([]);
  const [testNames, setTestNames] = useState<{ [type: string]: string[] }>({});
  const [testDetailsMap, setTestDetailsMap] = useState<{ [name: string]: TestDetails }>({});
  const [loading, setLoading] = useState(true);

  const { token } = useAuth(); // ✅ Use token from context

  useEffect(() => {
    const fetchTests = async () => {
      if (!token) {
        console.warn("🔐 No token found, skipping test fetch.");
        setLoading(false);
        return;
      }

      try {
        const res = await apiClient.get("/tests", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = res.data;

        if (Array.isArray(data)) {
          const grouped: { [type: string]: string[] } = {};
          const details: { [name: string]: TestDetails } = {};

          data.forEach((test: any) => {
            const type = test.department || "Unknown";
            const name = test.name || "Unnamed Test";

            if (!grouped[type]) grouped[type] = [];
            grouped[type].push(name);

            details[name] = {
              _id: test._id,
              price: test.price || 0,
              timeRequired: test.timeRequired || "N/A",
            };
          });

          setTestTypes(Object.keys(grouped));
          setTestNames(grouped);
          setTestDetailsMap(details);
        } else {
          console.error("Unexpected test data format", data);
        }
      } catch (error) {
        console.error("Error fetching test options", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTests();
  }, [token]);

  return { testTypes, testNames, testDetailsMap, loading };
}
