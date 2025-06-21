import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Users, Clock, DollarSign, Stethoscope, FileText } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PatientQueueCard } from "../components/PatientQueueCard";
import { TodayStatsCard } from "../components/TodayStatsCard";
import { useNavigate } from "react-router-dom";

interface Appointment {
  id: string;
  patientName: string;
  time: string;
  type: "new" | "followup";
  status: "waiting" | "in-consultation" | "completed";
  phone: string;
}

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const [appointments] = useState<Appointment[]>([
    {
      id: "1",
      patientName: "Ahmed Ali",
      time: "09:00 AM",
      type: "new",
      status: "waiting",
      phone: "+92 300 1234567"
    },
    {
      id: "2",
      patientName: "Fatima Khan",
      time: "09:30 AM",
      type: "followup",
      status: "waiting",
      phone: "+92 301 2345678"
    },
    {
      id: "3",
      patientName: "Mohammad Hassan",
      time: "10:00 AM",
      type: "new",
      status: "in-consultation",
      phone: "+92 302 3456789"
    }
  ]);

  const todayStats = {
    totalPatients: 12,
    completed: 5,
    waiting: 7,
    revenue: 15000
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Doctor Dashboard</h1>
            <p className="text-gray-600">Welcome back, Dr. Ahmad</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => navigate("/clinic/patient-queue")}>
              <Users className="h-4 w-4 mr-2" />
              View Queue
            </Button>
            <Button onClick={() => navigate("/clinic/opd-visit/new")}>
              <Stethoscope className="h-4 w-4 mr-2" />
              New Consultation
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <TodayStatsCard
            title="Total Patients"
            value={todayStats.totalPatients}
            icon={Users}
            color="blue"
          />
          <TodayStatsCard
            title="Completed"
            value={todayStats.completed}
            icon={FileText}
            color="green"
          />
          <TodayStatsCard
            title="Waiting"
            value={todayStats.waiting}
            icon={Clock}
            color="orange"
          />
          <TodayStatsCard
            title="Today's Revenue"
            value={`₹${todayStats.revenue}`}
            icon={DollarSign}
            color="purple"
          />
        </div>

        {/* Patient Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Appointments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="waiting" className="w-full">
              <TabsList>
                <TabsTrigger value="waiting">Waiting ({appointments.filter(a => a.status === 'waiting').length})</TabsTrigger>
                <TabsTrigger value="in-consultation">In Consultation</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>

              <TabsContent value="waiting" className="space-y-4 mt-4">
                {appointments.filter(a => a.status === 'waiting').map((appointment) => (
                  <PatientQueueCard
                    key={appointment.id}
                    appointment={appointment}
                    onStartConsultation={(id) => navigate(`/clinic/opd-visit/${id}`)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="in-consultation" className="space-y-4 mt-4">
                {appointments.filter(a => a.status === 'in-consultation').map((appointment) => (
                  <PatientQueueCard
                    key={appointment.id}
                    appointment={appointment}
                    onStartConsultation={(id) => navigate(`/clinic/opd-visit/${id}`)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="completed" className="space-y-4 mt-4">
                {appointments.filter(a => a.status === 'completed').map((appointment) => (
                  <PatientQueueCard
                    key={appointment.id}
                    appointment={appointment}
                    onStartConsultation={(id) => navigate(`/clinic/opd-visit/${id}`)}
                  />
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
