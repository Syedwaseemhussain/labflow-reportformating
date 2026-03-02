// hooks/useInvoiceGeneration.ts
import { useState, useCallback } from "react";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";
import { getLabDayRange } from "@/lib/dateUtils";
import { useLabFormat } from "@/hooks/useLabFormat";

export interface TestItem {
  _id: string;
  name: string;
  price: number;
  timeRequired?: string;
  type?: string;
  patientTestId: string;
}

export interface InvoiceData {
  _id?: string;
  invoiceNumber?: string;
  patientId: string;
  tests: Array<{
    test: string;
    testName: string;
    price: number;
    visitDate: Date;
    referredDoctorId?: string;
    referredByName?: string;
  }>;
  discount: number;
  paymentStatus: string;
  paymentMethod?: string;
  bankName?: string;
  paidAmount: number;
  totalAmount: number;
  accessPin?: string;
}

export interface UseInvoiceGenerationProps {
  onSuccess?: (invoice: InvoiceData) => void;
  onError?: (error: any) => void;
}

export const useInvoiceGeneration = ({ onSuccess, onError }: UseInvoiceGenerationProps = {}) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<InvoiceData | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const { settings } = useLabFormat();
  const labTimezone = settings?.timeZone || "Asia/Karachi";

  const validateInvoiceData = useCallback((
    selectedTests: TestItem[],
    status: string,
    paidAmount: number,
    totalAmount: number
  ): string | null => {
    if (!status) {
      return "Payment Status Required: Please select a payment status before proceeding.";
    }

    if (!selectedTests.some(t => t._id)) {
      return "No Tests Selected: Please add at least one test to proceed.";
    }

    const testIds = selectedTests.filter(t => t._id).map(t => t._id);
    const uniqueTestIds = new Set(testIds);

    if (testIds.length !== uniqueTestIds.size) {
      return "Duplicate Tests Detected: Please remove duplicate tests before proceeding.";
    }

    if (status === "Partially Paid" && (!paidAmount || isNaN(paidAmount) || paidAmount <= 0)) {
      return "Invalid Paid Amount: Please enter a valid amount for partial payment.";
    }

    if (status === "Partially Paid" && paidAmount >= totalAmount) {
      return "Partial payment amount cannot be greater than or equal to total amount.";
    }

    if (status === "Paid" && paidAmount !== totalAmount) {
      return "Paid amount must equal total amount for 'Paid' status.";
    }

    return null;
  }, []);


  const generateInvoice = useCallback(async ({
    patientId,
    tests,
    discountType,
    discount,
    fixedDiscount,
    paymentStatus,
    paymentMethod,
    bankName,
    paidAmount,
    totalAmount,
    selectedDoctorId,
    referredByName,
    packageMeta,
    sampleCollectionType,

  }: {
    patientId: string;
    tests: TestItem[];
    discountType: 'percentage' | 'fixed';
    discount: number;
    fixedDiscount: number;
    paymentStatus: string;
    paymentMethod?: string;
    bankName?: string;
    paidAmount: number;
    totalAmount: number;
    selectedDoctorId?: string;
    referredByName?: string;
    sampleCollectionType?: "lab" | "outside" | "home";
    packageMeta?: {
      packageId: string;
      packageName: string;
      packagePrice: number;
    };
  }) => {

    const validationError = validateInvoiceData(tests, paymentStatus, paidAmount, totalAmount);
    if (validationError) {
      toast({
        title: "Validation Error",
        description: validationError,
        variant: "destructive",
      });
      throw new Error(validationError);
    }

    setIsGenerating(true);
    const todayLabRange = getLabDayRange(new Date(), labTimezone);

    try {
      const testPayloads = tests
        .filter((test) => test._id)
        .map((test) => ({
          test: test._id,
          testName: test.name,
          patientTestId: test.patientTestId || undefined,
          price: test.price,
          visitDate: todayLabRange.start,
          referredDoctorId: selectedDoctorId || undefined,
          referredByName: (!selectedDoctorId && referredByName) ? referredByName : undefined,
        }));

      let response;
      const endpoint = generatedInvoice && generatedInvoice._id
        ? `/invoices/${generatedInvoice._id}`
        : "/invoices/create";

      const method = generatedInvoice && generatedInvoice._id ? "patch" : "post";

      response = await apiClient[method](
        endpoint,
        {
          patientId,
          tests: testPayloads,
          discountType,
          discount,
          fixedDiscount,
          paymentStatus,
          paymentMethod: paymentStatus === "Paid" || paymentStatus === "Partially Paid" ? paymentMethod : undefined,
          bankName: paymentStatus === "Paid" || paymentStatus === "Partially Paid" ? bankName : undefined,
          paidAmount: paymentStatus === "Paid" ? totalAmount : paymentStatus === "Partially Paid" ? Number(paidAmount) : 0,
          totalAmount,
          sampleCollectionType,
          referredByName,
          // ✅ PACKAGE SUPPORT
          packageId: packageMeta?.packageId,
          packageName: packageMeta?.packageName,
          packagePrice: packageMeta?.packagePrice,
        },
      );

      //console.log('response', response.data)

      const { invoice, accessPin } = response.data;
      const completeInvoice = { ...invoice, accessPin };

      setGeneratedInvoice(completeInvoice);

      toast({
        title: generatedInvoice ? "Invoice Updated" : "Invoice Created",
        description: `Invoice #: ${invoice.invoiceNumber}`,
      });

      onSuccess?.(completeInvoice);
      return completeInvoice;
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || "Invoice generation failed";

      if (errorMsg.includes("E11000 duplicate key error") || errorMsg.includes("already assigned")) {
        toast({
          title: "Duplicate Test Detected",
          description: "One or more tests have already been assigned today.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Invoice Generation Failed",
          description: errorMsg,
          variant: "destructive",
        });
      }

      onError?.(error);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [generatedInvoice, validateInvoiceData, toast, user, labTimezone, onSuccess, onError]);

  const resetInvoice = useCallback(() => {
    setGeneratedInvoice(null);
  }, []);

  return {
    generateInvoice,
    isGenerating,
    generatedInvoice,
    resetInvoice,
    setGeneratedInvoice,
  };
};