// src/api/patients/createPatient.ts
import { API_BASE_URL } from "@/lib/constants";
import {apiClient} from "@/lib/api"

export const createPatient = async (data: any, token: string, labName: string, userId: string) =>
{
     console.log("🧪 Form Values:", data);
     console.log("🔑 Token being sent:", token);

  const response = await apiClient.post(`${API_BASE_URL}/patients`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return response.data;
};
