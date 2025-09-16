import React, { useState } from "react";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import PatientTestSummary from "@patients/pages/PatientTestSummary";
import { Button } from "@/components/ui/button";
import PatientAndTestDialog from "./PatientAndTestDialog";

/**
 * TestFirstFlow: Step 1: Test Selector ➡ Step 2: Patient Registration ➡ Step 3: Assign Test + Invoice
 */
export default function TestFirstFlow({ onComplete, onPatientAdded }) {
  const [step, setStep] = useState(1);
  const [selectedTests, setSelectedTests] = useState([]);
  const [patient, setPatient] = useState(null);

  if (step === 1) {
    return (
      <PatientAndTestDialog
        onProceed={(tests) => {
          setSelectedTests(tests);
          setStep(2);
        }}
      />
    );
  }
  if (step === 2 && !patient) {
    return (
      <PatientRegistrationForm
        onSubmitSuccess={(pat) => {
          setPatient(pat);
          onPatientAdded?.(pat);
          setStep(3);
        }}
      />
    );
  }
  if (step === 3 && patient) {
    return (
      <PatientTestSummary
        patient={patient}
        preSelectedTests={selectedTests}
        onSuccess={() => {
          onComplete?.();
        }}
      />
    );
  }
  return null;
}