import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Phone, User, Stethoscope } from "lucide-react";

interface Appointment {
  id: string;
  patientName: string;
  time: string;
  type: "new" | "followup";
  status: "waiting" | "in-consultation" | "completed";
  phone: string;
}

interface PatientQueueCardProps {
  appointment: Appointment;
  onStartConsultation: (id: string) => void;
}

export function PatientQueueCard({ appointment, onStartConsultation }: PatientQueueCardProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-100 text-yellow-800";
      case "in-consultation":
        return "bg-blue-100 text-blue-800";
      case "completed":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getTypeColor = (type: string) => {
    return type === "new" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-800";
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-100 p-2 rounded-full">
              <User className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-lg">{appointment.patientName}</h3>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {appointment.time}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="h-4 w-4" />
                  {appointment.phone}
                </span>
              </div>
              <div className="flex gap-2 mt-2">
                <Badge className={getStatusColor(appointment.status)}>
                  {appointment.status.replace("-", " ")}
                </Badge>
                <Badge className={getTypeColor(appointment.type)}>
                  {appointment.type === "new" ? "New Patient" : "Follow-up"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {appointment.status === "waiting" && (
              <Button
                onClick={() => onStartConsultation(appointment.id)}
                className="bg-green-600 hover:bg-green-700"
              >
                <Stethoscope className="h-4 w-4 mr-2" />
                Start Consultation
              </Button>
            )}
            {appointment.status === "in-consultation" && (
              <Button
                onClick={() => onStartConsultation(appointment.id)}
                variant="outline"
              >
                Continue
              </Button>
            )}
            {appointment.status === "completed" && (
              <Button
                onClick={() => onStartConsultation(appointment.id)}
                variant="outline"
              >
                View Details
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}