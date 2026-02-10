import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { patientApiClient } from "@/lib/patientApi";
import { usePatientReportActions } from "@patient-portal/hooks/usePatientReportActions";

export default function PatientReportView() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { handleReportAction } = usePatientReportActions();

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<any | null>(null);
  const openedRef = useRef(false);

  useEffect(() => {
    const fetchReport = async () => {
      if (!id) {
        toast({
          title: "Invalid report link",
          description: "Missing report ID.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      try {
        const res = await patientApiClient.get(`/patient-reports/self/${id}`);
        setReport(res.data);
      } catch (err: any) {
        toast({
          title: "Unable to load report",
          description: err?.response?.data?.message || "Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [id, toast]);

  useEffect(() => {
    if (loading || openedRef.current || !report) return;

    const paid = report.paymentStatus?.toLowerCase() === "paid";
    if (!paid) {
      toast({
        title: "Payment Required",
        description: "Please complete the payment to access this report.",
        variant: "destructive",
      });
      return;
    }

    openedRef.current = true;
    handleReportAction("view", report);
  }, [loading, report, handleReportAction, toast]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-lg">Loading report...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-lg">Report not found.</p>
          <Button onClick={() => navigate("/patient/profile")}>
            Back to Profile
          </Button>
        </div>
      </div>
    );
  }

  const paid = report.paymentStatus?.toLowerCase() === "paid";

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center space-y-3">
        <p className="text-lg">
          {paid ? "Opening your report..." : "Payment required to view report."}
        </p>
        <Button onClick={() => navigate("/patient/profile")}>
          Back to Profile
        </Button>
      </div>
    </div>
  );
}
