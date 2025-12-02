import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useState, useEffect } from "react";
import { getLabBillingHistory, markInvoicePaid } from "../api/billingapi";
import { AlertTriangle, Calendar, CreditCard, RefreshCw, Download, Printer, Eye, CheckCircle, Receipt } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { PDFViewer, pdf, Document, Page, Text, View, StyleSheet, Font, Image } from '@react-pdf/renderer';
import { NurrixLogoBase64, NurrixCompanyLogoBase64 } from "@/constants/NurrixLogo";
import { apiClient } from "@/lib/api";


interface BillingHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    lab: {
        _id: string;
        name: string;
        contact: string;
        address: string;
        city: string;
        plan: string;
        planPrice?: number;
    };
}

// ✅ Safe number formatting function
const formatPrice = (price: number | undefined | null): string => {
    if (price === undefined || price === null) return "0";
    return price.toLocaleString();
};

const LabFlowLogo = ({ plainMode = false }: { plainMode?: boolean }) => (
    <Image
        src={NurrixLogoBase64}
        style={{
            position: 'absolute',
            right: 2.5,
            width: 75,
            height: 75,
            opacity: 0.85,
        }}
        fixed
    />
);

const NurrixLogo = ({ plainMode = false }: { plainMode?: boolean }) => (
    <Image
        src={NurrixCompanyLogoBase64}
        style={{
            position: 'absolute',
            left: 2.5,
            width: 100,
            height: 50,
            opacity: 0.85,
        }}
        fixed
    />
);

// Helper functions for validity and cycle details
const getCycleDescription = (billingCycle: string) => {
    const cycle = billingCycle?.toLowerCase() || 'monthly';
    if (cycle.includes('quarter')) return 'Quarterly (x3 Months)';
    if (cycle.includes('annual')) return 'Annual (x12 Months)';
    if (cycle.includes('bi-annual') || cycle.includes('biannual')) return 'Bi-Annual (x6 Months)';
    if (cycle.includes('semi-annual')) return 'Semi-Annual (x6 Months)';
    return 'Monthly (x1 Month)';
};

const getCycleMultiplier = (billingCycle: string) => {
    const cycle = billingCycle?.toLowerCase() || 'monthly';
    if (cycle.includes('quarter')) return 3;
    if (cycle.includes('annual')) return 12;
    if (cycle.includes('bi-annual') || cycle.includes('biannual')) return 6;
    if (cycle.includes('semi-annual')) return 6;
    return 1;
};

const formatDateBusiness = (dateInput: any): string => {
    try {
        const date = new Date(dateInput?.$date || dateInput);
        return date.toLocaleDateString('en-PK', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        }).replace(/,/g, '').replace(/\s+/g, '-');
    } catch {
        return 'Invalid Date';
    }
};

const getValidityEndDate = (invoice: any) => {
    const invoiceDate = new Date(invoice.createdAt?.$date || invoice.createdAt || Date.now());
    const multiplier = getCycleMultiplier(invoice.billingCycle);
    const endDate = new Date(invoiceDate);
    endDate.setMonth(endDate.getMonth() + multiplier);
    return endDate;
};

const getValidityPeriod = (invoice: any) => {
    const startDate = new Date(invoice.createdAt?.$date || invoice.createdAt || Date.now());
    const endDate = getValidityEndDate(invoice);
    return `${formatDateBusiness(startDate)} to ${formatDateBusiness(endDate)}`;
};

const getDueDate = (invoice: any) => {
    const invoiceDate = new Date(invoice.createdAt?.$date || invoice.createdAt || Date.now());
    const dueDate = new Date(invoiceDate);
    dueDate.setDate(dueDate.getDate() + 5); // 5 days for payment
    return dueDate;
};

// ✅ PDF Document Component using @react-pdf/renderer
const InvoicePDFDocument = (
    { invoice, labData, billingData, companyInfo }:
        { invoice: any; labData: any; billingData?: any, companyInfo: any; }) => {

    // ✅ Title change based on status
    const documentTitle = invoice.status === 'paid' ? 'RECEIPT' : 'INVOICE';

    // Calculate subscription amount
    const calculateSubscription = (billingCycle: string, planPrice: number) => {
        const cycleMonths = billingCycle?.toLowerCase().includes('month') ? 1 :
            billingCycle?.toLowerCase().includes('quarter') ? 3 :
                billingCycle?.toLowerCase().includes('annual') ? 12 : 1;
        return planPrice * cycleMonths;
    };

    const planPrice = billingData?.planPrice || labData.planPrice || 0;
    const subscriptionAmount = calculateSubscription(invoice.billingCycle, planPrice);
    const contactNumber = billingData?.contactNumber || labData.contactNumber || labData.contact || 'N/A';
    const address = billingData?.address || labData.address || 'N/A';
    const city = billingData?.city || labData.city || 'N/A';
    const labName = billingData?.labName || labData.name || 'Lab Name';
    const plan = billingData?.plan || labData.plan;

    // ✅ USE DYNAMIC COMPANY INFO
    const companyName = companyInfo?.companyName;
    const companyAddress = companyInfo?.companyAddress;
    const companyCity = companyInfo?.companyCity;
    const companyEmail = companyInfo?.companyEmail;
    const companyPhone = companyInfo?.companyPhone;

    // ✅ Payment details
    const paymentDate = invoice.paidAt ? formatDateBusiness(invoice.paidAt) : '';
    const paymentMethod = invoice.paymentMethod || '';
    const transactionId = invoice.transactionId || '';

    // Format payment method display
    const getPaymentMethodDisplay = (method: string) => {
        switch (method?.toLowerCase()) {
            case 'bank_transfer': return 'Bank Transfer';
            case 'easy_paisa': return 'Easy Paisa';
            case 'jazz_cash': return 'Jazz Cash';
            case 'sada_pay': return 'Sada Pay';
            default: return method?.toUpperCase() || '';
        }
    };

    // ✅ PDF Styles
    const styles = StyleSheet.create({
        page: {
            padding: 40,
            fontFamily: 'Helvetica',
            backgroundColor: '#fff',
            position: 'relative',
        },
        header: {
            marginBottom: 30,
            textAlign: 'center',
            borderBottom: '1px solid #ccc',
            paddingBottom: 20,
        },
        companyName: {
            fontSize: 28,
            fontWeight: 'bold',
            color: '#1e293b',
            marginBottom: 5,
        },
        companyTagline: {
            fontSize: 12,
            color: '#64748b',
            marginBottom: 10,
        },
        invoiceTitle: {
            fontSize: 24,
            fontWeight: 'bold',
            color: '#0f766e',
            marginTop: 20,
        },
        receiptTitle: {
            fontSize: 24,
            fontWeight: 'bold',
            color: '#10b981',
            marginTop: 20,
        },
        section: {
            marginBottom: 20,
        },
        sectionTitle: {
            fontSize: 14,
            fontWeight: 'bold',
            color: '#334155',
            marginBottom: 10,
            borderBottom: '1px solid #e2e8f0',
            paddingBottom: 5,
        },
        gridContainer: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginBottom: 25,
        },
        fromToContainer: {
            width: '48%',
        },
        fromToTitle: {
            fontSize: 12,
            fontWeight: 'bold',
            color: '#475569',
            marginBottom: 8,
        },
        fromToContent: {
            backgroundColor: '#f8fafc',
            padding: 15,
            borderRadius: 4,
            border: '1px solid #e2e8f0',
        },
        companyNameText: {
            fontSize: 14,
            fontWeight: 'bold',
            color: '#1e293b',
            marginBottom: 5,
        },
        addressText: {
            fontSize: 10,
            color: '#475569',
            lineHeight: 1.5,
        },
        invoiceDetailsContainer: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: invoice.status === 'paid' ? '#f0fdf4' : '#f0f9ff',
            padding: 15,
            borderRadius: 6,
            marginBottom: 25,
            border: invoice.status === 'paid' ? '1px solid #86efac' : '1px solid #bae6fd',
        },
        detailBox: {
            width: '25%',
        },
        detailLabel: {
            fontSize: 10,
            color: invoice.status === 'paid' ? '#047857' : '#0369a1',
            fontWeight: 'bold',
            marginBottom: 4,
        },
        detailValue: {
            fontSize: 12,
            fontWeight: 'bold',
            color: invoice.status === 'paid' ? '#065f46' : '#0c4a6e',
        },
        table: {
            width: '100%',
            marginBottom: 30,
            border: '1px solid #cbd5e1',
            borderRadius: 4,
        },
        tableHeader: {
            flexDirection: 'row',
            backgroundColor: '#1e293b',
            color: '#fff',
            paddingVertical: 8,
            paddingHorizontal: 10,
        },
        tableHeaderCell: {
            flex: 1,
            fontSize: 11,
            fontWeight: 'bold',
            color: '#fff',
        },
        tableRow: {
            flexDirection: 'row',
            borderBottom: '1px solid #e2e8f0',
            paddingVertical: 12,
            paddingHorizontal: 10,
        },
        tableCell: {
            flex: 1,
            fontSize: 10,
            color: '#334155',
        },
        descriptionCell: {
            flex: 2,
            fontSize: 10,
            color: '#334155',
        },
        validityText: {
            fontSize: 7,
            color: '#666',
            marginTop: 2,
            lineHeight: 1.2,
        },
        totalRow: {
            flexDirection: 'row',
            backgroundColor: '#f1f5f9',
            paddingVertical: 15,
            paddingHorizontal: 10,
            borderTop: '2px solid #cbd5e1',
        },
        totalLabel: {
            flex: 3,
            fontSize: 12,
            fontWeight: 'bold',
            color: '#0f766e',
            textAlign: 'right',
            paddingRight: 10,
        },
        totalValue: {
            flex: 1,
            fontSize: 14,
            fontWeight: 'bold',
            color: '#0f766e',
            textAlign: 'right',
        },
        paymentDetailsContainer: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            backgroundColor: '#f0fdf4',
            padding: 15,
            borderRadius: 6,
            marginBottom: 25,
            border: '1px solid #86efac',
        },
        paymentBox: {
            width: '33%',
        },
        paymentLabel: {
            fontSize: 10,
            color: '#047857',
            fontWeight: 'bold',
            marginBottom: 4,
        },
        paymentValue: {
            fontSize: 12,
            fontWeight: 'bold',
            color: '#065f46',
        },
        footer: {
            position: 'absolute',
            bottom: 20,
            left: 40,
            right: 40,
            textAlign: 'center',
            fontSize: 9,
            color: '#64748b',
            borderTop: '1px solid #e2e8f0',
            paddingTop: 10,
        },
        statusStamp: {
            position: 'absolute',
            top: 150,
            right: 40,
            transform: 'rotate(15deg)',
            backgroundColor: '#10b981',
            color: 'white',
            paddingHorizontal: 20,
            paddingVertical: 8,
            borderRadius: 4,
            fontSize: 16,
            fontWeight: 'bold',
            opacity: 0.7,
        },
    });

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'paid': return { backgroundColor: '#10b981', color: '#fff' };
            case 'overdue': return { backgroundColor: '#ef4444', color: '#fff' };
            default: return { backgroundColor: '#3b82f6', color: '#fff' };
        }
    };

    const statusStyle = getStatusColor(invoice.status);

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* ✅ PAID STAMP for paid invoices */}
                {invoice.status === 'paid' && (
                    <View style={styles.statusStamp}>
                        <Text>PAID</Text>
                    </View>
                )}

                {/* Header */}
                <View style={styles.header}>
                    {/* ✅ Watermark Logo */}
                    <LabFlowLogo />
                    <NurrixLogo />

                    {/* ✅ Conditional Title based on status */}
                    {invoice.status === 'paid' ? (
                        <Text style={styles.receiptTitle}>RECEIPT</Text>
                    ) : (
                        <Text style={styles.invoiceTitle}>INVOICE</Text>
                    )}

                    <Text style={styles.companyName}></Text>
                    <Text style={styles.companyName}></Text>
                    <Text style={styles.companyName}></Text>
                </View>

                {/* From / To Section */}
                <View style={styles.gridContainer}>
                    <View style={styles.fromToContainer}>
                        <Text style={styles.fromToTitle}>FROM:</Text>
                        <View style={styles.fromToContent}>
                            <Text style={styles.companyNameText}>{companyName}</Text>
                            <Text style={styles.addressText}>{companyAddress}</Text>
                            <Text style={styles.addressText}>{companyCity}, PK 46000</Text>
                            <Text style={styles.addressText}>Email: {companyEmail}</Text>
                            {companyPhone && (
                                <Text style={styles.addressText}>Phone: {companyPhone}</Text>
                            )}
                        </View>
                    </View>

                    <View style={styles.fromToContainer}>
                        <Text style={styles.fromToTitle}>BILL TO:</Text>
                        <View style={styles.fromToContent}>
                            <Text style={styles.companyNameText}>{labName}</Text>
                            <Text style={styles.addressText}>{address}</Text>
                            <Text style={styles.addressText}>{city}</Text>
                            <Text style={styles.addressText}>{contactNumber}</Text>
                        </View>
                    </View>
                </View>

                {/* Invoice Details */}
                <View style={styles.invoiceDetailsContainer}>
                    <View style={styles.detailBox}>
                        <Text style={styles.detailLabel}>{invoice.status === 'paid' ? 'RECEIPT #' : 'INVOICE #'}</Text>
                        <Text style={styles.detailValue}>{invoice.invoiceNumber || 'N/A'}</Text>
                        <Text style={styles.validityText}>
                            Valid Till: {formatDateBusiness(getValidityEndDate(invoice))}
                        </Text>
                    </View>
                    <View style={styles.detailBox}>
                        <Text style={styles.detailLabel}>
                            {invoice.status === 'paid' ? 'ISSUE DATE' : 'DATE CREATED'}
                        </Text>
                        <Text style={styles.detailValue}>
                            {formatDateBusiness(invoice.createdAt)}
                        </Text>
                        <Text style={styles.validityText}>
                            Period: {getValidityPeriod(invoice)}
                        </Text>
                    </View>
                    {invoice.status !== 'paid' && (
                        <View style={styles.detailBox}>
                            <Text style={styles.detailLabel}>DUE DATE</Text>
                            <Text style={[styles.detailValue, {
                                color: invoice.status === 'overdue' ? '#dc2626' : '#0c4a6e'
                            }]}>
                                {formatDateBusiness(getDueDate(invoice))}
                            </Text>
                            {invoice.status === 'overdue' && (
                                <Text style={[styles.validityText, { color: '#dc2626' }]}>
                                    Payment overdue
                                </Text>
                            )}
                        </View>
                    )}
                    <View style={styles.detailBox}>
                        <Text style={styles.detailLabel}>BILLING CYCLE</Text>
                        <Text style={styles.detailValue}>{invoice.billingCycle || 'Monthly'}</Text>
                        <Text style={styles.validityText}>
                            {getCycleDescription(invoice.billingCycle)}
                        </Text>
                    </View>
                </View>

                {/* Items Table */}
                <View style={styles.table}>
                    {/* Table Header */}
                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableHeaderCell, { width: '70%' }]}>DESCRIPTION</Text>
                        <Text style={[styles.tableHeaderCell, { width: '30%', textAlign: 'right' }]}>AMOUNT (PKR)</Text>
                    </View>

                    {/* Table Row */}
                    <View style={styles.tableRow}>
                        <View style={[styles.descriptionCell, { width: '70%' }]}>
                            <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>
                                Subscription - {plan} Plan
                            </Text>
                            <Text style={{ fontSize: 8, color: '#64748b' }}>
                                Base Price: Rs {planPrice.toLocaleString()} per month
                            </Text>
                            <Text style={{ fontSize: 8, color: '#64748b' }}>
                                {getCycleDescription(invoice.billingCycle)}
                            </Text>
                            <Text style={{ fontSize: 8, color: '#64748b', marginTop: 2 }}>
                                Validity: {getValidityPeriod(invoice)}
                            </Text>
                        </View>
                        <Text style={[styles.tableCell, { width: '30%', textAlign: 'right' }]}>
                            Rs. {subscriptionAmount.toLocaleString()}
                        </Text>
                    </View>

                    {/* Total Row */}
                    <View style={styles.totalRow}>
                        <Text style={[styles.totalLabel, { width: '70%' }]}>
                            {invoice.status === 'paid' ? 'AMOUNT PAID:' : 'TOTAL AMOUNT:'}
                        </Text>
                        <Text style={[styles.totalValue, { width: '30%' }]}>
                            Rs. {subscriptionAmount.toLocaleString()}
                        </Text>
                    </View>
                </View>

                {/* ✅ PAYMENT DETAILS SECTION (Only for paid invoices) */}
                {invoice.status === 'paid' && paymentDate && (
                    <View style={styles.paymentDetailsContainer}>
                        <View style={styles.paymentBox}>
                            <Text style={styles.paymentLabel}>PAYMENT DATE</Text>
                            <Text style={styles.paymentValue}>{paymentDate}</Text>
                        </View>
                        <View style={styles.paymentBox}>
                            <Text style={styles.paymentLabel}>PAYMENT MODE</Text>
                            <Text style={styles.paymentValue}>{getPaymentMethodDisplay(paymentMethod)}</Text>
                        </View>
                        <View style={styles.paymentBox}>
                            <Text style={styles.paymentLabel}>TRANSACTION ID</Text>
                            <Text style={styles.paymentValue}>
                                {transactionId || 'N/A'}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Footer */}
                <View style={styles.footer}>
                    <Text>For any queries, please contact: {companyEmail}</Text>
                    {invoice.status === 'paid' ? (
                        <Text>This is an official receipt for payment received.</Text>
                    ) : (
                        <Text>This is a system generated invoice.</Text>
                    )}
                </View>

            </Page>
        </Document>
    );
};

// ✅ Simple Invoice Component - PRINT FRIENDLY (For HTML preview only)
const InvoicePreview = ({ invoice, labData, billingData, companyInfo }:
    { invoice: any; labData: any; billingData?: any, companyInfo?: any }) => {
    if (!invoice) return <div className="p-8 text-center">Loading invoice...</div>;

    const calculateSubscription = (billingCycle: string, planPrice: number) => {
        const cycleMonths = billingCycle?.toLowerCase().includes('month') ? 1 :
            billingCycle?.toLowerCase().includes('quarter') ? 3 :
                billingCycle?.toLowerCase().includes('annual') ? 12 : 1;

        return planPrice * cycleMonths;
    };

    const planPrice = billingData?.planPrice || labData.planPrice || 0;
    const subscriptionAmount = calculateSubscription(invoice.billingCycle, planPrice);
    const contactNumber = billingData?.contactNumber || labData.contactNumber || labData.contact || 'N/A';
    const address = billingData?.address || labData.address || 'N/A';
    const city = billingData?.city || labData.city || 'N/A';
    const labName = billingData?.labName || labData.name || 'Lab Name';
    const plan = billingData?.plan || labData.plan || 'Basic';

    // ✅ Title change based on status
    const documentTitle = invoice.status === 'paid' ? 'RECEIPT' : 'INVOICE';
    const titleIcon = invoice.status === 'paid' ? <Receipt className="h-5 w-5" /> : <Printer className="h-5 w-5" />;

    // Format payment method
    const getPaymentMethodDisplay = (method: string) => {
        switch (method?.toLowerCase()) {
            case 'bank_transfer': return 'Bank Transfer';
            case 'easy_paisa': return 'Easy Paisa';
            case 'jazz_cash': return 'Jazz Cash';
            case 'sada_pay': return 'Sada Pay';
            default: return method?.toUpperCase() || '';
        }
    };

    // ✅ USE DYNAMIC COMPANY INFO
    const companyName = companyInfo?.companyName;
    const companyAddress = companyInfo?.companyAddress;
    const companyCity = companyInfo?.companyCity;
    const companyEmail = companyInfo?.companyEmail;

    return (
        <div id="invoice-content" className="bg-white p-6 max-w-4xl mx-auto">
            {/* ✅ Title with icon based on status */}
            <div className="text-center mb-8 border-b pb-4">
                <div className="flex items-center justify-center gap-3 mb-2">
                    {titleIcon}
                    <h1 className="text-3xl font-bold text-gray-800">{documentTitle}</h1>
                </div>
                <p className="text-gray-600 mt-2">Professional Laboratory Management</p>
            </div>

            {/* ✅ PAID STAMP */}
            {invoice.status === 'paid' && (
                <div className="absolute top-32 right-12 transform rotate-12">
                    <div className="bg-green-500 text-white px-6 py-2 rounded-md shadow-lg border-2 border-green-600">
                        <span className="font-bold text-lg">PAID</span>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <div>
                    <h3 className="font-semibold text-gray-700 mb-3 text-lg">From:</h3>
                    <div className="space-y-1">
                        <p className="text-gray-800 font-medium">{companyName}</p>
                        <p className="text-gray-600">{companyAddress}</p>
                        <p className="text-gray-600">{companyCity}</p>
                        <p className="text-gray-600">{companyEmail}</p>
                    </div>
                </div>

                <div className="bg-gray-50 p-4 rounded-lg border">
                    <h3 className="font-semibold text-gray-700 mb-3 text-lg">BILL TO:</h3>
                    <div className="space-y-1">
                        <p className="text-gray-800 font-medium">{labName}</p>
                        <p className="text-gray-600">{contactNumber}</p>
                        <p className="text-gray-600">{address}, {city}</p>
                    </div>
                </div>
            </div>

            {/* Invoice Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 p-4 bg-blue-50 rounded-lg">
                <div>
                    <span className="font-semibold text-gray-700">
                        {invoice.status === 'paid' ? 'Receipt #:' : 'Invoice #:'}
                    </span>
                    <p className="text-gray-800">{invoice.invoiceNumber || 'N/A'}</p>
                </div>
                <div>
                    <span className="font-semibold text-gray-700">Date:</span>
                    <p className="text-gray-800">
                        {formatDateBusiness(invoice.createdAt)}
                    </p>
                </div>
                <div>
                    <span className="font-semibold text-gray-700">Billing Cycle:</span>
                    <p className="text-gray-800">{invoice.billingCycle || 'Monthly'}</p>
                </div>
            </div>

            {/* Items Table */}
            <div className="mb-8">
                <table className="w-full border-collapse">
                    <thead>
                        <tr className="bg-gray-800 text-white">
                            <th className="p-3 text-left font-semibold">Description</th>
                            <th className="p-3 text-right font-semibold">Amount (PKR)</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr className="border-b">
                            <td className="p-3">
                                <div>
                                    <p className="font-medium">Monthly Subscription - {plan} Plan</p>
                                    <p className="text-sm text-gray-500 mt-1">
                                        {invoice.billingCycle || 'Monthly'} × Rs {formatPrice(planPrice)}
                                    </p>
                                </div>
                            </td>
                            <td className="p-3 text-right font-semibold">
                                Rs. {formatPrice(subscriptionAmount)}
                            </td>
                        </tr>

                        {/* Total Row */}
                        <tr className="bg-gray-100 font-bold">
                            <td className="p-3 text-right">
                                {invoice.status === 'paid' ? 'Amount Paid:' : 'Total Amount:'}
                            </td>
                            <td className="p-3 text-right text-lg">Rs. {formatPrice(subscriptionAmount)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* ✅ PAYMENT DETAILS (Only for paid invoices) */}
            {invoice.status === 'paid' && invoice.paidAt && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                    <h3 className="font-bold text-green-800 mb-3 text-lg flex items-center gap-2">
                        <CheckCircle className="h-5 w-5" />
                        PAYMENT DETAILS
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <span className="font-medium text-green-700">Payment Date:</span>
                            <p className="font-semibold text-green-900">{formatDateBusiness(invoice.paidAt)}</p>
                        </div>
                        <div>
                            <span className="font-medium text-green-700">Payment Mode:</span>
                            <p className="font-semibold text-green-900">{getPaymentMethodDisplay(invoice.paymentMethod)}</p>
                        </div>
                        <div>
                            <span className="font-medium text-green-700">Transaction ID:</span>
                            <p className="font-semibold text-green-900">{invoice.transactionId || 'N/A'}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Status and Footer */}
            <div className="flex justify-between items-center border-t pt-6">
                <div>
                    <Badge className={
                        invoice.status === 'paid' ? 'bg-green-500 text-white' :
                            invoice.status === 'overdue' ? 'bg-red-500 text-white' :
                                'bg-blue-500 text-white'
                    }>
                        Status: {invoice.status?.toUpperCase() || 'PENDING'}
                    </Badge>
                </div>
                <div className="text-right text-sm text-gray-500">
                    {invoice.status === 'paid' ? (
                        <>
                            <p>Official Payment Receipt</p>
                            <p>Thank you for your payment!</p>
                        </>
                    ) : (
                        <>
                            <p>System Generated Invoice</p>
                            <p>No signature required</p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// ✅ MAIN COMPONENT
export default function BillingHistoryModal({ isOpen, onClose, lab }: BillingHistoryModalProps) {
    const [billingData, setBillingData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [pdfLoading, setPdfLoading] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);
    const [showPDFPreview, setShowPDFPreview] = useState(false);
    const [paymentInfo, setPaymentInfo] = useState({
        paymentDate: new Date().toISOString().split('T')[0],
        paymentMethod: "cash",
        transactionId: "",
        notes: ""
    });
    const [companyInfo, setCompanyInfo] = useState({
        companyName: '',
        companyAddress: '',
        companyCity: '',
        companyPhone: '',
        companyEmail: '',
        companyLogo: '',
    });

    useEffect(() => {
        const fetchCompanyInfo = async () => {
            try {
                const res = await apiClient.get('/company-settings');
                const d = res.data;
                setCompanyInfo({
                    companyName: d.companyName || d.name || '',
                    companyAddress: d.companyAddress || d.address || '',
                    companyCity: d.companyCity || d.city || '',
                    companyPhone: d.companyPhone || d.phone || '',
                    companyEmail: d.companyEmail || d.email || '',
                    companyLogo: d.companyLogo || d.logo || ''
                });
            } catch (error) {
                console.error('Failed to fetch company info:', error);
            }
        };

        fetchCompanyInfo();
    }, []);

    // ✅ Safe lab data with defaults
    const safeLab = {
        _id: lab?._id || '',
        name: lab?.name || 'Lab',
        contact: lab?.contact || 'N/A',
        address: lab?.address || 'N/A',
        city: lab?.city || 'N/A',
        plan: lab?.plan || 'Basic',
        planPrice: lab?.planPrice || 0
    };

    // Fetch data
    useEffect(() => {
        if (!safeLab._id || !isOpen) return;

        const fetchData = async () => {
            try {
                setLoading(true);
                const billingData = await getLabBillingHistory(safeLab._id);
                setBillingData(billingData);
            } catch (err) {
                console.error("Data fetch failed", err);
                toast({
                    title: "Data Load Failed",
                    description: "Failed to load billing data",
                    variant: "destructive"
                });
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [safeLab._id, isOpen]);

    const handleViewInvoice = (invoice: any) => {
        setSelectedInvoice(invoice);
        setShowInvoiceModal(true);
    };

    const handlePaymentReceived = (invoice: any) => {
        setSelectedInvoice(invoice);
        setShowPaymentModal(true);
    };

    const refreshAll = async () => {
        try {
            setLoading(true);
            const billingData = await getLabBillingHistory(safeLab._id);
            setBillingData(billingData);
            toast({
                title: "Data Refreshed",
                description: "Billing data updated successfully"
            });
        } catch (e) {
            console.error("Refresh failed", e);
            toast({
                title: "Refresh Failed",
                description: "Failed to refresh data",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const getStatusClass = (status: string) => {
        if (!status) return "bg-gray-100 text-gray-800";

        switch (status.toLowerCase()) {
            case "paid": return "bg-green-100 text-green-800";
            case "overdue": return "bg-red-100 text-red-800";
            case "cancelled": return "bg-orange-100 text-orange-800";
            default: return "bg-blue-100 text-blue-800";
        }
    };

    const formatMonth = (isoDate: string) => {
        if (!isoDate) return "Invalid Date";

        try {
            const d = new Date(isoDate);
            return d.toLocaleString("default", { month: "short", year: "numeric" });
        } catch {
            return "Invalid Date";
        }
    };

    const formatPaymentDate = (date: string | { $date: string } | undefined) => {
        if (!date) return "-";

        try {
            const dateStr = typeof date === 'string' ? date : date?.$date;
            if (!dateStr) return "-";
            return new Date(dateStr).toLocaleDateString('en-IN');
        } catch {
            return "-";
        }
    };

    // ✅ BETTER PDF Download with @react-pdf/renderer
    const handleDownloadPDF = async () => {
        if (!selectedInvoice) return;

        try {
            setPdfLoading(true);
            toast({
                title: "Generating PDF",
                description: "Please wait...",
            });

            // Create PDF document
            const pdfDoc = InvoicePDFDocument({
                invoice: selectedInvoice,
                labData: safeLab,
                billingData: billingData,
                companyInfo: companyInfo
            });

            // Generate blob and download
            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            // ✅ Change filename based on status
            const fileName = selectedInvoice.status === 'paid'
                ? `receipt-${selectedInvoice.invoiceNumber || 'receipt'}.pdf`
                : `invoice-${selectedInvoice.invoiceNumber || 'invoice'}.pdf`;
            link.download = fileName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast({
                title: selectedInvoice.status === 'paid' ? "Receipt Downloaded" : "Invoice Downloaded",
                description: selectedInvoice.status === 'paid'
                    ? "Payment receipt has been downloaded successfully"
                    : "Invoice PDF has been downloaded successfully"
            });

        } catch (error) {
            console.error("PDF download failed:", error);
            toast({
                title: "Download Failed",
                description: "Please try again",
                variant: "destructive"
            });
        } finally {
            setPdfLoading(false);
        }
    };

    // ✅ Better Print Function
    const handlePrintInvoice = async () => {
        if (!selectedInvoice) return;

        try {
            setPdfLoading(true);

            // Create PDF document
            const pdfDoc = InvoicePDFDocument({
                invoice: selectedInvoice,
                labData: safeLab,
                billingData: billingData,
                companyInfo: companyInfo
            });

            // Generate blob and open in new window for printing
            const blob = await pdf(pdfDoc).toBlob();
            const url = URL.createObjectURL(blob);

            const printWindow = window.open(url, '_blank');
            if (printWindow) {
                printWindow.onload = () => {
                    printWindow.print();
                };
            }

        } catch (error) {
            console.error("Print failed:", error);
            toast({
                title: "Print Failed",
                description: "Please try the PDF download option",
                variant: "destructive"
            });
        } finally {
            setPdfLoading(false);
        }
    };

    // ✅ Show PDF Preview
    const handleShowPDFPreview = () => {
        setShowPDFPreview(true);
    };

    const handleSubmitPayment = async () => {
        if (!selectedInvoice) return;

        try {
            setLoading(true);
            await markInvoicePaid({
                invoiceId: selectedInvoice._id?.$oid || selectedInvoice._id,
                billingId: billingData?._id?.$oid || billingData?._id,
                paymentDate: paymentInfo.paymentDate,
                paymentMethod: paymentInfo.paymentMethod,
                transactionId: paymentInfo.transactionId || undefined,
                notes: paymentInfo.notes || undefined
            });

            toast({
                title: "✅ Payment Recorded Successfully",
                description: `Invoice ${selectedInvoice.invoiceNumber} marked as PAID and converted to receipt`,
                variant: "default"
            });

            await refreshAll();
            setShowPaymentModal(false);
            setPaymentInfo({
                paymentDate: new Date().toISOString().split('T')[0],
                paymentMethod: "cash",
                transactionId: "",
                notes: ""
            });

            // ✅ Automatically show the receipt
            setTimeout(() => {
                toast({
                    title: "📄 Receipt Generated",
                    description: "Your payment receipt is ready to view/download",
                    action: (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                // Find the updated invoice with paid status
                                const updatedInvoice = billingData?.history?.find(
                                    (inv: any) => inv._id?.$oid === selectedInvoice._id?.$oid
                                ) || selectedInvoice;
                                handleViewInvoice({ ...updatedInvoice, status: 'paid' });
                            }}
                        >
                            View Receipt
                        </Button>
                    ),
                });
            }, 1000);

        } catch (error) {
            console.error("Payment recording failed", error);
            toast({
                title: "❌ Payment Failed",
                description: "Failed to record payment. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    // Safe date calculations
    const nextBillRaw = billingData?.nextBillingDate?.$date || billingData?.nextBillingDate;
    const nextBill = nextBillRaw ? new Date(nextBillRaw) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const today = new Date();
    const daysLeft = Math.ceil((nextBill.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    const overdue = daysLeft < 0;

    // Safe history array
    const history = Array.isArray(billingData?.history) ? billingData.history : [];

    return (
        <>
            {/* MAIN BILLING MODAL */}
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-4xl w-[95vw] max-h-[85vh] overflow-y-auto rounded-xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                            <CreditCard className="h-5 w-5" />
                            Billing History – {safeLab.name}
                        </DialogTitle>
                    </DialogHeader>

                    {/* LAB DETAILS CARD */}
                    <Card className="rounded-lg border">
                        <CardContent className="p-4 space-y-3 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex flex-col">
                                    <span className="font-medium">Lab Name</span>
                                    <span className="text-muted-foreground">{safeLab.name}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-medium">Contact Number</span>
                                    <span className="text-muted-foreground">{safeLab.contact}</span>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-medium">Current Plan</span>
                                    <Badge className="w-fit mt-1">{safeLab.plan}</Badge>
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-medium">Monthly Price</span>
                                    <span className="text-green-600 font-semibold">
                                        Rs {formatPrice(safeLab.planPrice)}/month
                                    </span>
                                </div>
                            </div>

                            <Separator className="my-2" />

                            <div className="p-3 rounded-lg border bg-gray-50 flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {overdue ? <AlertTriangle className="h-4 w-4 text-red-600" /> : <Calendar className="h-4 w-4 text-blue-600" />}
                                    <span className="font-medium">Next Bill:</span>
                                    <span className={overdue ? "text-red-600" : "text-muted-foreground"}>
                                        {nextBill.toISOString().split("T")[0]} ({Math.abs(daysLeft)} days {overdue ? "overdue" : "left"})
                                    </span>
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={refreshAll}
                                    disabled={loading}
                                    className="flex items-center gap-1 text-xs"
                                >
                                    <RefreshCw className={loading ? "animate-spin h-3 w-3" : "h-3 w-3"} />
                                    Refresh
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* INVOICE HISTORY TABLE */}
                    <div className="mt-4 rounded-lg border bg-white overflow-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-[#008080] text-white">
                                <tr>
                                    <th className="p-3 text-left">Invoice No.</th>
                                    <th className="p-3 text-left">Bill Month</th>
                                    <th className="p-3 text-left">Cycle</th>
                                    <th className="p-3 text-left">Amount</th>
                                    <th className="p-3 text-left">Status</th>
                                    <th className="p-3 text-left">Paid On</th>
                                    <th className="p-3 text-left">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((inv: any, index: number) => (
                                    <tr key={inv._id?.$oid || inv._id || index} className="border-b hover:bg-gray-50">
                                        <td className="p-3 font-medium">
                                            <div className="flex items-center gap-2">
                                                {inv.status === 'paid' && <Receipt className="h-4 w-4 text-green-600" />}
                                                {inv.invoiceNumber || `INV-${index + 1}`}
                                            </div>
                                        </td>
                                        <td className="p-3">{formatMonth(inv.createdAt?.$date || inv.createdAt)}</td>
                                        <td className="p-3">{inv.billingCycle || 'Monthly'}</td>
                                        <td className="p-3 font-semibold">Rs {formatPrice(inv.amount)}</td>
                                        <td className="p-3">
                                            <Badge className={getStatusClass(inv.status)}>
                                                {inv.status === 'paid' ? 'PAID RECEIPT' : inv.status || 'unknown'}
                                            </Badge>
                                        </td>
                                        <td className="p-3">
                                            {inv.status === "paid" ? formatPaymentDate(inv.paidAt) : "-"}
                                        </td>
                                        <td className="p-3">
                                            <div className="flex gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleViewInvoice(inv)}
                                                    className="text-xs h-8"
                                                >
                                                    {inv.status === 'paid' ? 'View Receipt' : 'View Invoice'}
                                                </Button>

                                                {inv.status === "generated" && (
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handlePaymentReceived(inv)}
                                                        className="text-xs h-8 bg-blue-600 hover:bg-blue-700"
                                                    >
                                                        Payment Received
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {!loading && history.length === 0 && (
                            <div className="p-6 text-center text-muted-foreground">
                                No invoices available yet
                            </div>
                        )}

                        {loading && (
                            <div className="p-6 text-center text-muted-foreground">
                                <RefreshCw className="animate-spin h-5 w-5 mx-auto mb-2" />
                                Loading invoices...
                            </div>
                        )}
                    </div>

                    <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-4">
                        <Button
                            onClick={refreshAll}
                            variant="outline"
                            disabled={loading}
                            className="flex-1 text-xs flex items-center justify-center gap-1"
                        >
                            <RefreshCw className={loading ? "animate-spin h-3 w-3" : "h-3 w-3"} />
                            Refresh Invoices
                        </Button>
                        <Button
                            onClick={onClose}
                            className="flex-1 bg-[#0A2463] text-xs hover:bg-[#0A2463]/90"
                        >
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* PAYMENT MODAL */}
            <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <CreditCard className="h-5 w-5" />
                            Mark Payment Received
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <Card>
                            <CardContent className="p-3">
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                    <div>
                                        <span className="font-medium">Invoice:</span>
                                        <div>{selectedInvoice?.invoiceNumber || 'N/A'}</div>
                                    </div>
                                    <div>
                                        <span className="font-medium">Amount:</span>
                                        <div className="font-semibold">Rs {formatPrice(selectedInvoice?.amount)}</div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="space-y-3">
                            <div>
                                <label className="text-sm font-medium">Payment Date</label>
                                <input
                                    type="date"
                                    value={paymentInfo.paymentDate}
                                    onChange={(e) => setPaymentInfo({ ...paymentInfo, paymentDate: e.target.value })}
                                    className="w-full p-2 border rounded-md"
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium">Payment Method</label>
                                <select
                                    value={paymentInfo.paymentMethod}
                                    onChange={(e) => setPaymentInfo({ ...paymentInfo, paymentMethod: e.target.value })}
                                    className="w-full p-2 border rounded-md"
                                >
                                    <option value="cash">Cash</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                    <option value="cheque">Cheque</option>
                                    <option value="easy_paisa">Easy Paisa</option>
                                    <option value="jazz_cash">Jazz Cash</option>
                                    <option value="sada_pay">Sada Pay</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium">Transaction ID (Optional)</label>
                                <input
                                    type="text"
                                    value={paymentInfo.transactionId}
                                    onChange={(e) => setPaymentInfo({ ...paymentInfo, transactionId: e.target.value })}
                                    placeholder="Enter transaction reference"
                                    className="w-full p-2 border rounded-md"
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowPaymentModal(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmitPayment}
                            disabled={loading}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            {loading ? "Processing..." : "✅ Mark as Paid"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* INVOICE/RECEIPT PREVIEW MODAL */}
            <Dialog open={showInvoiceModal} onOpenChange={setShowInvoiceModal}>
                <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {selectedInvoice?.status === 'paid' ? (
                                <>
                                    <Receipt className="h-5 w-5 text-green-600" />
                                    Receipt - {selectedInvoice?.invoiceNumber || 'N/A'}
                                </>
                            ) : (
                                <>
                                    <Printer className="h-5 w-5" />
                                    Invoice - {selectedInvoice?.invoiceNumber || 'N/A'}
                                </>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="p-4">
                        <InvoicePreview
                            invoice={selectedInvoice}
                            labData={safeLab}
                            billingData={billingData}
                            companyInfo={companyInfo}
                        />
                    </div>

                    <DialogFooter className="flex gap-2 sm:gap-0 mt-4">
                        <Button
                            variant="outline"
                            onClick={() => setShowInvoiceModal(false)}
                            className="flex-1"
                        >
                            Close
                        </Button>
                        <Button
                            onClick={handleShowPDFPreview}
                            className="flex-1 bg-purple-600 hover:bg-purple-700"
                        >
                            <Eye className="h-4 w-4 mr-2" />
                            PDF Preview
                        </Button>
                        <Button
                            onClick={handleDownloadPDF}
                            disabled={pdfLoading}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                        >
                            <Download className={`h-4 w-4 mr-2 ${pdfLoading ? 'animate-spin' : ''}`} />
                            {pdfLoading ? "Generating..." : (selectedInvoice?.status === 'paid' ? "Download Receipt" : "Download PDF")}
                        </Button>
                        <Button
                            onClick={handlePrintInvoice}
                            disabled={pdfLoading}
                            className="flex-1 bg-blue-600 hover:bg-blue-700"
                        >
                            <Printer className="h-4 w-4 mr-2" />
                            {pdfLoading ? "Printing..." : "Print"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* PDF PREVIEW MODAL */}
            <Dialog open={showPDFPreview} onOpenChange={setShowPDFPreview} className="max-w-6xl">
                <DialogContent className="max-w-6xl w-[95vw] h-[90vh]">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedInvoice?.status === 'paid'
                                ? `Receipt Preview - ${selectedInvoice?.invoiceNumber}`
                                : `Invoice Preview - ${selectedInvoice?.invoiceNumber}`}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="h-[calc(90vh-100px)]">
                        {selectedInvoice && (
                            <PDFViewer width="100%" height="100%">
                                <InvoicePDFDocument
                                    invoice={selectedInvoice}
                                    labData={safeLab}
                                    billingData={billingData}
                                    companyInfo={companyInfo}
                                />
                            </PDFViewer>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowPDFPreview(false)}
                        >
                            Close
                        </Button>
                        <Button
                            onClick={handleDownloadPDF}
                            disabled={pdfLoading}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            <Download className={`h-4 w-4 mr-2 ${pdfLoading ? 'animate-spin' : ''}`} />
                            {pdfLoading ? "Generating..." : (selectedInvoice?.status === 'paid' ? "Download Receipt" : "Download")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}