import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Filter,
  Plus,
  Search,
  FileText,
  ArrowUpDown,
  MoreHorizontal,
  CalendarClock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";

// Sample test data
const testData = [
  {
    id: "TS-1234",
    patientName: "John Doe",
    patientId: "P-5678",
    testType: "Blood Glucose",
    status: "completed",
    priority: "normal",
    sampleReceivedAt: "2025-04-06T10:30:00",
    price: 45.0,
  },
  {
    id: "TS-1235",
    patientName: "Sarah Johnson",
    patientId: "P-5679",
    testType: "Complete Blood Count",
    status: "pending",
    priority: "high",
    sampleReceivedAt: "2025-04-06T11:45:00",
    price: 95.0,
  },
  {
    id: "TS-1236",
    patientName: "Michael Smith",
    patientId: "P-5680",
    testType: "Liver Function",
    status: "in-progress",
    priority: "normal",
    sampleReceivedAt: "2025-04-06T09:15:00",
    price: 120.0,
  },
  {
    id: "TS-1237",
    patientName: "Emily Wilson",
    patientId: "P-5681",
    testType: "Urinalysis",
    status: "pending",
    priority: "low",
    sampleReceivedAt: "2025-04-06T14:30:00",
    price: 35.0,
  },
  {
    id: "TS-1238",
    patientName: "Robert Brown",
    patientId: "P-5682",
    testType: "Thyroid Panel",
    status: "completed",
    priority: "normal",
    sampleReceivedAt: "2025-04-05T16:20:00",
    price: 150.0,
  },
  {
    id: "TS-1239",
    patientName: "Maria Garcia",
    patientId: "P-5683",
    testType: "Lipid Profile",
    status: "completed",
    priority: "normal",
    sampleReceivedAt: "2025-04-05T13:10:00",
    price: 80.0,
  },
  {
    id: "TS-1240",
    patientName: "David Lee",
    patientId: "P-5684",
    testType: "Hemoglobin A1C",
    status: "in-progress",
    priority: "high",
    sampleReceivedAt: "2025-04-06T10:00:00",
    price: 65.0,
  },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "in-progress":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-800 border-red-200";
    case "normal":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "low":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default function Tests() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const { toast } = useToast();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const filteredTests = testData.filter((test) => {
    const matchesSearch =
      test.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.testType.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || test.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = (testId: string, newStatus: string) => {
    toast({
      title: "Test status updated",
      description: `Test ${testId} status changed to ${newStatus}`,
    });
  };

  const handleAddTest = () => {
    toast({
      title: "New test added",
      description: "The test has been successfully registered",
    });
  };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Test Management</h1>

        <Dialog>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add New Test
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>Register New Test</DialogTitle>
              <DialogDescription>Enter details for the new test to be conducted</DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="test-info" className="pt-3">
              <TabsList className="grid grid-cols-2 w-[400px]">
                <TabsTrigger value="test-info">Test Information</TabsTrigger>
                <TabsTrigger value="patient-info">Patient Information</TabsTrigger>
              </TabsList>
              <TabsContent value="test-info" className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="test-type">Test Type</Label>
                    <Select>
                      <SelectTrigger id="test-type">
                        <SelectValue placeholder="Select test type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="blood-glucose">Blood Glucose</SelectItem>
                        <SelectItem value="cbc">Complete Blood Count</SelectItem>
                        <SelectItem value="liver-function">Liver Function</SelectItem>
                        <SelectItem value="urinalysis">Urinalysis</SelectItem>
                        <SelectItem value="lipid-profile">Lipid Profile</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select>
                      <SelectTrigger id="priority">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="low">Low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Price ($)</Label>
                    <Input id="price" type="number" min="0" placeholder="0.00" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sample-date">Sample Received</Label>
                    <Input id="sample-date" type="datetime-local" />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Input id="notes" placeholder="Any additional information" />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="patient-info" className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="patient-name">Patient Name</Label>
                    <Input id="patient-name" placeholder="Full name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="patient-id">Patient ID</Label>
                    <Input id="patient-id" placeholder="Patient ID or new patient" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="age">Age</Label>
                    <Input id="age" type="number" min="0" placeholder="Age in years" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">Gender</Label>
                    <Select>
                      <SelectTrigger id="gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="contact">Contact Number</Label>
                    <Input id="contact" placeholder="Phone number" />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter>
              <Button onClick={handleAddTest}>Register Test</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex w-full md:w-1/3 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tests, patients, or IDs..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in-progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Test ID</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Test Type</TableHead>
              <TableHead>
                <div className="flex items-center">
                  Status
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </div>
              </TableHead>
              <TableHead>
                <div className="flex items-center">
                  Priority
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </div>
              </TableHead>
              <TableHead>
                <div className="flex items-center">
                  Received
                  <ArrowUpDown className="ml-2 h-4 w-4" />
                </div>
              </TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTests.map((test) => (
              <TableRow key={test.id}>
                <TableCell className="font-medium">{test.id}</TableCell>
                <TableCell>
                  <div>
                    <div>{test.patientName}</div>
                    <div className="text-xs text-muted-foreground">{test.patientId}</div>
                  </div>
                </TableCell>
                <TableCell>{test.testType}</TableCell>
                <TableCell>
                  <Select
                    defaultValue={test.status}
                    onValueChange={(value) => handleStatusChange(test.id, value)}
                  >
                    <SelectTrigger className="w-[120px] h-8">
                      <SelectValue>
                        <Badge variant="outline" className={getStatusColor(test.status)}>
                          {test.status}
                        </Badge>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={getPriorityColor(test.priority)}>
                    {test.priority}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center">
                    <CalendarClock className="mr-2 h-4 w-4 text-muted-foreground" />
                    {formatDate(test.sampleReceivedAt)}
                  </div>
                </TableCell>
                <TableCell className="text-right">${test.price.toFixed(2)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem>
                        <FileText className="mr-2 h-4 w-4" />
                        Generate Report
                      </DropdownMenuItem>
                      <DropdownMenuItem>View Details</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
