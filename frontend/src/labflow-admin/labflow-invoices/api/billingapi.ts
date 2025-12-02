import { apiClient } from "@/lib/api";



// generate invoice
export async function generateInvoice(invoiceData: {
    labId: string;
    billingId: string;
    plan: string;
    planPrice: number;
    billingCycle: string;
    amount: number;
    nextBillingDate: string;
    manualDiscount?: {
        type: "percentage" | "fixed";
        value: number;
        reason?: string;
    };
    cycleDiscount?: {
        type: "percentage";
        value: number;
        reason?: string;
    };
}) {
    const res = await apiClient.post("/billing/generate-invoice", invoiceData);
    return res.data;
}


export async function getLabBillingHistory(labId: string) {
    const res = await apiClient.get(`/billing/history/${labId}`);
    return res.data;
}


export async function markInvoicePaid(payload: {
    invoiceId: string;
    billingId: string;
    paymentDate: string;
    paymentMethod: string;
    transactionId?: string;
    notes?: string;
}) {
    const res = await apiClient.patch(`/billing/mark-paid`, payload);
    return res.data;
}

// Add this function to your billingapi.ts
export const generateInvoicePDF = async (invoiceId: string) => {
    const response = await fetch(`/api/invoices/${invoiceId}/generate-pdf`, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/pdf',
        },
    });

    if (!response.ok) {
        throw new Error('Failed to generate PDF');
    }

    return await response.blob();
};