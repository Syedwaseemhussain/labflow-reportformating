import { apiClient } from "@/lib/api";


    //-------------------Fetch Regents from Lab Test------------
    export async function fetchTestPerformItems(testIds: string[], token?: string) {
        const params = new URLSearchParams();
        params.set("testIds", testIds.join(","));

        return apiClient.get(`/sample-collections/test-perform-items?${params.toString()}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        }).then(res => res.data);
    }

    //------------------- Consumption for Test-Perform---------------
    export async function consumeForTestPerform(payload, token) {
      return apiClient.post('/sample-collections/consume-test-perform', payload, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then(res => res.data);
    }


