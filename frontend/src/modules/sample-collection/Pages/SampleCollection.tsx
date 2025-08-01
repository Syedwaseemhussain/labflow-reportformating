import {PatientSampleList } from "@sample-collection/components/PatientSampleList";
import { TestTube } from "lucide-react";


export default function SampleCollection() {


  return (
      <div className="animate-fade-in">
        <div className="flex items-center gap-2 mb-6">

          <h1 className="font-bold text-3xl">Sample Collection</h1>
                </div>

                <PatientSampleList />

              </div>
  );
}