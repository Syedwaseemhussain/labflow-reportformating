import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, Download, Share } from "lucide-react";

interface Medicine {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface PatientInfo {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
}

interface ConsultationData {
  vitals: any;
  symptoms: string;
  diagnosis: string;
  prescription: Medicine[];
  notes: string;
}

interface PrescriptionPreviewProps {
  patientInfo: PatientInfo;
  consultationData: ConsultationData;
  onClose: () => void;
}

export function PrescriptionPreview({ patientInfo, consultationData, onClose }: PrescriptionPreviewProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Implement PDF download logic
    console.log("Download prescription as PDF");
  };

  const handleShare = () => {
    // Implement share functionality
    console.log("Share prescription");
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            <span>Prescription Preview</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Print
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="prescription-content bg-white p-8 rounded-lg border">
          {/* Header */}
          <div className="text-center border-b pb-4 mb-6">
            <h1 className="text-2xl font-bold text-blue-800">LabFlow Clinic</h1>
            <p className="text-gray-600">Dr. Ahmad Ali • MBBS, MD</p>
            <p className="text-sm text-gray-500">Reg. No: 12345 | Ph: +92 300 1234567</p>
          </div>

          {/* Patient Info */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <h3 className="font-semibold text-gray-800">Patient Information</h3>
              <p><strong>Name:</strong> {patientInfo.name}</p>
              <p><strong>Age:</strong> {patientInfo.age} years</p>
              <p><strong>Gender:</strong> {patientInfo.gender}</p>
              <p><strong>Phone:</strong> {patientInfo.phone}</p>
            </div>
            <div className="text-right">
              <p><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
              <p><strong>Patient ID:</strong> {patientInfo.id}</p>
            </div>
          </div>

          {/* Diagnosis */}
          {consultationData.diagnosis && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-2">Diagnosis</h3>
              <p className="text-gray-700">{consultationData.diagnosis}</p>
            </div>
          )}

          {/* Prescription */}
          {consultationData.prescription.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-3">Prescription</h3>
              <div className="space-y-3">
                {consultationData.prescription.map((medicine, index) => (
                  <div key={medicine.id} className="border-l-2 border-blue-500 pl-3">
                    <p className="font-medium">{index + 1}. {medicine.name}</p>
                    <p className="text-gray-600">
                      {medicine.dosage} • {medicine.frequency} • {medicine.duration}
                    </p>
                    {medicine.instructions && (
                      <p className="text-sm text-gray-500">Instructions: {medicine.instructions}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          {consultationData.notes && (
            <div className="mb-6">
              <h3 className="font-semibold text-gray-800 mb-2">Doctor's Notes</h3>
              <p className="text-gray-700">{consultationData.notes}</p>
            </div>
          )}

          {/* Footer */}
          <div className="border-t pt-4 mt-8 text-center text-sm text-gray-500">
            <p>This prescription is computer generated and valid for 30 days from the date of issue.</p>
            <p>For any queries, please contact: +92 300 1234567</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
