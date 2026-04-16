import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pencil, FileText, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PatientEditDialog } from "./PatientEditDialog";
import { calculateAge } from "@/lib/utils";
import { IfHasPermission } from "@/components/secure/IfHasPermission";


interface PatientTest {
  id: string;
  name: string;
  date: string;
  status: "pending" | "completed" | "cancelled";
}

interface PatientCardProps {
  patient: {
    id: string;
    name: string;
    age: string;
    gender: string;
    contact: string;
    recentTests: PatientTest[];
  };
  onNewTest?: (patient: PatientCardProps["patient"]) => void;
   onEdit?: (patient: PatientCardProps["patient"]) => void;
}

export function PatientCard({ patient, onNewTest, onEdit }: PatientCardProps) {
  const navigate = useNavigate();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const getStatusClass = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
   <>
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-5">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-lg">{patient.name}</h3>
            <p className="text-sm text-muted-foreground">
              {patient.age} •
              {patient?.gender? patient.gender.charAt(0).toUpperCase()+patient.gender.slice(1): "-"}
              • {patient.id}
            </p>
            <p className="text-sm">{patient.contact}</p>
          </div>
          <div className="flex flex-wrap gap-2 justify-start sm:justify-end">
           <IfHasPermission permission="profile_patient">
            <Button
              variant="outline"
              size="sm"
              className="text-sm px-2.5 sm:px-3 h-8"
              onClick={() => navigate(`/lab/patients/${patient.id}`)}
            >
              <User className="h-4 w-4 mr-1" />
              Profile
            </Button>
           </IfHasPermission>
            <Button
              variant="outline"
              size="sm"
              className="text-sm px-2.5 sm:px-3 h-8"
              onClick={() => onNewTest?.(patient)}
            >
              <FileText className="h-4 w-4 mr-1" />
              New Test
            </Button>

          <IfHasPermission permission="edit_patient">
            <Button
              variant="outline"
              size="sm"
              className="h-8"
              onClick={() => onEdit?.(patient)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </IfHasPermission>

          </div>
        </div>

        {Array.isArray(patient.recentTests) && patient.recentTests.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium mb-2">Recent Tests</h4>
            <div className="space-y-2">
              {patient.recentTests.map((test) => (
                <div
                  key={test.id}
                  className="flex justify-between items-center py-1 px-2 bg-gray-50 rounded text-sm"
                >
                  <span>{test.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">{formatDate(test.date)}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${getStatusClass(test.status)}`}
                    >
                      {test.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>

    </>
  );
}
