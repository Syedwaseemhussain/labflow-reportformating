import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlayCircle, AlertTriangle, ClipboardCheck } from "lucide-react";

export default function StartProcessing() {
  const { id } = useParams();

  return (
     <div className="animate-fade-in">
       <div className="flex justify-between items-center mb-6">
         <div>
           <h1 className="text-2xl font-bold flex items-center gap-2">
             <PlayCircle className="h-6 w-6 text-primary" />
             Test Result Entry
           </h1>
           <p className="text-muted-foreground">Test ID: {id}</p>
         </div>

         <Button variant="outline">
           <AlertTriangle className="mr-2 h-4 w-4" />
           Report Issue
         </Button>
       </div>

       <Card>
         <CardHeader>
           <CardTitle>Enter Test Results</CardTitle>
           <CardDescription>
             Please fill in all required test results and related information carefully
           </CardDescription>
         </CardHeader>
         <CardContent>
           <ResultEntryForm testId={id || ""} />
         </CardContent>
       </Card>
     </div>
   );
 }