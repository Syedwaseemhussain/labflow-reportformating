import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";

export function usePatient(patientId: string) {
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const { data } = await apiClient.get(`/patients/by-patient-id/${patientId}`);
        setPatient(data);
      } catch (error: any) {
        toast({
          title: "Error loading patient",
          description: error.response?.data?.message || error.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (patientId) fetchPatient();
  }, [patientId, toast]);

  return { patient, loading };
}
