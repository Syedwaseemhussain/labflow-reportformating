import { apiClient } from "@/lib/api";
export async function fetchPendingSamplePatients() {
  try {
    const response = await apiClient.get('/sample-collections/pending');
    return response.data;
  } catch (error: any) {
    console.error('Failed to fetch pending sample patients:', error);
    throw new Error(error?.response?.data?.message || 'Failed to load patients');
  }
}

export async function submitSampleCollection(data: any) {
  try {
    const response = await apiClient.post('/sample-collection', data);
    return response.data;
  } catch (error: any) {
    console.error('Failed to submit sample collection:', error);
    throw new Error(error?.response?.data?.message || 'Failed to submit collection');
  }
}