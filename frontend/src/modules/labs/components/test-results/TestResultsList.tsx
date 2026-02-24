// import React, { useEffect, useState } from "react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
// import { apiClient } from "@/lib/api";

// interface TestResult {
//   id: string;
//   patientName: string;
//   testName: string;
//   visitDate: string;
//   status: string;
// }

// export default function TestResultsList() {
//   const [testResults, setTestResults] = useState<TestResult[]>([]);

//   useEffect(() => {
//     const fetchTests = async () => {
//       try {
//         const token = localStorage.getItem("labflow_token");
//         const res = await apiClient.get("/patient-tests/by-lab", {
//           headers: { Authorization: `Bearer ${token}` }
//         });

//         const transformed = res.data.map((t: any) => ({
//           id: t._id,
//           patientName: t.patient?.fullName || "-",
//           testName: t.testName || t.test?.testName || "-",
//           status: t.status,
//         }));

//         setTestResults(transformed);
//       } catch (err) {
//         console.error("❌ Failed to fetch test results:", err);
//       }
//     };

//     fetchTests();
//   }, []);

//   return (
//    <Card>
//       <CardHeader>
//         <CardTitle>Assigned Tests</CardTitle>
//       </CardHeader>
//       <CardContent>
//         <Table>
//           <TableHeader>
//             <TableRow>
//               <TableHead>Patient</TableHead>
//               <TableHead>Test</TableHead>
//               <TableHead>Date</TableHead>
//               <TableHead>Status</TableHead>
//             </TableRow>
//           </TableHeader>
//           <TableBody>
//             {testResults.length === 0 ? (
//               <TableRow>
//                 <TableCell colSpan={4} className="text-center text-muted-foreground">
//                   No tests found
//                 </TableCell>
//               </TableRow>
//             ) : (
//               testResults.map((result) => (
//                 <TableRow key={result.id}>
//                   <TableCell>{result.patientName}</TableCell>
//                   <TableCell>{result.testName}</TableCell>
//                   <TableCell>{result.visitDate}</TableCell>
//                   <TableCell className="capitalize">{result.status}</TableCell>
//                 </TableRow>
//               ))
//             )}
//           </TableBody>
//         </Table>
//       </CardContent>
//     </Card>
//   );
// }
