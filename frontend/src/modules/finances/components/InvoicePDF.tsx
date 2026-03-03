import React from "react";
import {
    Document,
    Page,
    Text,
    View,
    StyleSheet,
    Image,
} from "@react-pdf/renderer";
import { calculateAge } from "@/lib/utils";
import { NurrixLogoBase64 } from "@/constants/NurrixLogo";
import { registerPDFFonts } from "@/lib/pdfFonts";
import { LabFlowHeader, LabFlowFooter } from "@/modules/labbranding/pdf/LabFlowPDF";
import { WelfareHeader, WelfareFooter } from "@/modules/labbranding/pdf/WelfarePDF";
import { SimpleFormatHeader, SimpleFormatFooter } from "@/modules/labbranding/pdf/IdcPDF";
import { TraditionalFooter, TraditionalHeader } from "@/modules/labbranding/pdf/traditionalPDF";
import { InvoiceCalculationResult } from "../hooks/invoiceCalculations";
import { Footer } from "react-day-picker";
import { useLabFormat } from "@/hooks/useLabFormat";

registerPDFFonts();

/* ================= TYPES ================= */

export interface InvoicePDFProps {
    patient: any;
    tests: any[];
    invoice?: any;
    pricing: InvoiceCalculationResult;
    branding?: any;
    accessPin?: string;
    formatCurrency: (n: number) => string;
    formatDate: (d: Date | string) => string;
    formatDateTime: (d: Date | string) => string;
    layout?: "A4" | "A5" | "A4Half" | "80mm";
    hideLabCopy?: boolean; // ✅ A4Half patient-only
    logoBase64?: string | null;
    qrCodeBase64?: string | null;
    baseUrl: string;
    printedBy?: string;
    printedAt?: Date | string;
    referredByName? : string;
    sampleCollectionType?: string;
}

/* ================= HELPERS ================= */

const getValidTests = (tests: any[]) =>
    tests.filter((t) => (t.status || "").toLowerCase() !== "cancelled");

const getPatientDob = (patient: any): string | Date | undefined => {
    if (patient?.dateOfBirth) return patient.dateOfBirth;
    if (patient?.dobPrecision === 'year' && patient?.birthYear) {
        return new Date(`${patient.birthYear}-01-01T00:00:00.000Z`).toISOString();
    }
    return undefined;
};

const formatRegistry = {
    labflow: { Header: LabFlowHeader, Footer: LabFlowFooter },
    welfare: { Header: WelfareHeader, Footer: WelfareFooter },
    IDC: { Header: SimpleFormatHeader, Footer: SimpleFormatFooter },
    traditional: { Header: TraditionalHeader, Footer: TraditionalFooter },
};

/* ================= UPDATED STYLES ================= */

const styles = StyleSheet.create({
    /* -------- 80mm RECEIPT IMPROVED -------- */
    receiptPage: {
        padding: 10,
        fontSize: 8,
        fontWeight: 800,
        fontFamily: "Helvetica",

    },
    receiptHeaderSection: {
        marginBottom: 10,
    },
    receiptPatientSection: {
        padding: 4,
        marginBottom: 10,
    },
    receiptTestsSection: {
        marginBottom: 10,
    },
    receiptSectionTitle: {
        fontSize: 8,
        fontWeight: 800,
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    receiptTableHeader: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingBottom: 2,
        marginBottom: 2,
    },
    receiptTableHeaderText: {
        fontSize: 7.5,
        fontWeight: 700,
    },
    receiptTestRow: {
        flexDirection: 'row',
        paddingVertical: 2,
    },
    receiptTestCell: {
        fontSize: 9,
        lineHeight: 1.25,
        wordBreak: "break-word" as any,
    },
    receiptTotalsSection: {
        padding: 8,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        marginBottom: 10,
    },
    receiptQrSection: {
        padding: 8,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderWidth: 1,
        marginBottom: 10,
    },
    receiptQrContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    receiptFooterSection: {
        marginTop: 8,
        paddingTop: 6,
        borderTopWidth: 1,
    },
    receiptRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 2,
    },
    receiptLabel: {
        fontSize: 9,
        fontWeight: 700,
        color: '#000000',
    },
    receiptValue: {
        fontSize: 9,
        color: '#000000',
    },

    // ✅ ADD THESE MISSING STYLES
    receiptDivider: {
        marginVertical: 4,
        borderTopWidth: 1,
        borderTopStyle: 'dashed',
        borderTopColor: '#000000',
    },
    receiptQrBox: {
        backgroundColor: '#fff',
        padding: 4,
        borderRadius: 3,
        borderWidth: 1,

        borderColor: '#ddd',
    },

    /* -------- A4 / A5 -------- */
    regularPage: {
        padding: 20,
        fontSize: 10,
        fontFamily: "Helvetica",
        position: "relative",
    },
    regularPageContainer: {
        flex: 1,
        flexDirection: "column",
        position: "relative",
        minHeight: "100%",
    },
    regularContent: {
        flex: 1,
        marginBottom: 40,
    },
    regularFooter: {
        position: "absolute",
        bottom: 10,
        left: 20,
        right: 20,
        height: 30,
        borderTopWidth: 1,
        borderTopColor: "#eee",
        paddingTop: 4,
    },

    /* -------- A4 HALF -------- */
    a4HalfPage: {
        padding: 10,
        fontSize: 9,
        fontFamily: "Helvetica",
        position: "relative",
    },
    halfContainer: {
        flexDirection: "row",
        width: "100%",
        height: "100%",
    },
    halfPage: {
        width: "50%",
        padding: 10,
        borderRightWidth: 1,
        borderRightStyle: "dashed",
        borderRightColor: "#ccc",
        position: "relative",
    },
    fullPage: {
        width: "100%",
        padding: 10,
        position: "relative",
    },
    copyLabel: {
        textAlign: "center",
        fontSize: 10,
        fontWeight: 700,
        marginBottom: 6,
        backgroundColor: "#f0f0f0",
        padding: 4,
        borderRadius: 3,
    },
    a4HalfFooter: {
        position: "absolute",
        bottom: 8,
        left: 10,
        right: 10,
        borderTopWidth: 1,
        borderTopColor: "#eee",
        paddingTop: 3,
    },

    /* -------- COMMON -------- */
    section: { marginBottom: 8 },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 3,
    },
    tableHeader: {
        flexDirection: "row",
        borderBottomWidth: 1,
        borderBottomColor: "#000",
        paddingBottom: 3,
        marginBottom: 3,
    },
    tableRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 2,
        paddingVertical: 1,
    },
    bold: { fontWeight: 700 },
    amountBox: {
        backgroundColor: "#f5f5f5",
        padding: 8,
        marginTop: 8,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: "#ddd",
    },
    watermark: {
        position: "absolute",
        top: "30%",
        left: "15%",
        right: "15%",
        fontSize: 36,
        color: "red",
        opacity: 0.15,
        transform: "rotate(-25deg)",
        textAlign: "center",
        fontWeight: 700,
    },
    qrContainer: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#3b82f6",
        backgroundColor: "#f0f9ff",
        padding: 6,
        borderRadius: 4,
        marginTop: 10,
    },
});

/* ================= 80MM RECEIPT - IMPROVED VERSION ================= */

function Receipt80mm(props: InvoicePDFProps) {
    const {
        patient,
        tests,
        invoice,
        pricing,
        branding,
        formatCurrency,
        formatDate,
        formatDateTime,
        qrCodeBase64,
        accessPin,
        baseUrl,
        logoBase64,
    } = props;

    const validTests = getValidTests(tests);
    // console.log("PDF TESTS:", tests);
    // console.log("PATIENT IN PDF:", patient);

    // ✅ Helper function to split long text
    const splitText = (text: string, maxLength: number) => {
        if (!text) return '';
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength - 3) + '...';
    };

    return (
        <Page
            size={{ width: 226.77, height: 900 }} // fixed height
            wrap                                   // 🔥 MOST IMPORTANT
            style={styles.receiptPage}
        >

            {/* ========== COMPACT CUSTOM HEADER ========== */}
            <View style={{
                alignItems: 'center',
                marginBottom: 8,
                borderBottomWidth: 1,
                paddingBottom: 6,
            }}>
                {logoBase64 && (
                    <Image
                        src={logoBase64}
                        style={{ width: 30, height: 30, marginBottom: 3 }}
                    />
                )}

                <Text style={{
                    fontSize: 14,
                    fontWeight: 800,
                    textAlign: 'center',
                    marginBottom: 1,
                    textTransform: 'uppercase',
                }}>
                    {splitText(branding?.name || 'DIAGNOSTIC CENTER', 25)}
                </Text>

                {branding?.tagline && (
                    <Text style={{
                        fontSize: 6,
                        textAlign: 'center',
                        marginBottom: 2,
                        color: '#020202',
                    }}>
                        {splitText(branding.tagline, 35)}
                    </Text>
                )}

                {branding?.address && (
                    <Text
                        style={{
                            fontSize: 7,
                            textAlign: 'center',
                            lineHeight: 1.3,
                            color: '#000000',
                            marginBottom: 2,
                        }}
                    >
                        {branding.address} - {branding.city}
                    </Text>
                )}


                {/* <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}> */}
                {branding?.contact && (
                    <Text style={{ fontSize: 7, color: '#000000', marginBottom: 1 }}>
                        Phone: {branding.contact}
                    </Text>
                )}

                {branding?.email && (
                    <Text style={{ fontSize: 7, color: '#000000' }}>
                        Email: {branding.email}
                    </Text>
                )}

                {/* </View> */}
            </View>

            {/* ========== INVOICE HEADER ========== */}
            <View style={{
                padding: 4,
                alignItems: 'center',
                marginBottom: 4,
            }}>
                <Text style={{ fontSize: 8, fontWeight: 800, color: '#000000', textTransform: 'uppercase' }}>
                    INVOICE RECEIPT
                </Text>
                <Text style={{ fontSize: 6.5, color: '#000000' }}>
                    {invoice?.invoiceNumber || 'N/A'}
                </Text>
            </View>

            {invoice?.paymentStatus && (
                <Text style={{ fontSize: 14, fontWeight: 800, textAlign: "center", marginBottom: 6 }}>
                    {invoice.paymentStatus === "Paid"
                        ? "[PAID]"
                        : invoice.paymentStatus === "Partially Paid"
                            ? "[PARTIAL]"
                            : "[UNPAID]"}
                </Text>
            )}


            {/* ========== PATIENT INFO ========== */}
            <View style={styles.receiptPatientSection}>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Invoice #:</Text>
                    <Text style={styles.receiptValue}>{invoice?.invoiceNumber || "N/A"}</Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Date:</Text>
                    <Text style={styles.receiptValue}>{formatDate(invoice?.createdAt || new Date())}</Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Patient ID:</Text>
                    <Text style={styles.receiptValue}>{patient?.patientId}</Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Name:</Text>
                    <Text style={[styles.receiptValue, { fontWeight: 700 }]}>{patient?.fullName}</Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Age/Gender:</Text>
                    <Text style={styles.receiptValue}>
                        {patient?.age || calculateAge(getPatientDob(patient)) || "-"}/{patient?.gender}
                    </Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Contact:</Text>
                    <Text style={styles.receiptValue}>
                        {patient.contactNumber || "-"}
                    </Text>
                </View>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>ReferredByName By:</Text>
                    <Text style={styles.receiptValue}>
                        {props.referredByName || "-"}
                    </Text>
                </View>
                {props.sampleCollectionType && (
                    <View style={styles.receiptRow}>
                        <Text style={styles.receiptLabel}>Sample Collected:</Text>
                        <Text style={styles.receiptValue}>{props.sampleCollectionType}</Text>
                    </View>
                )}
            </View>

            {/* ========== ALL TESTS TABLE ========== */}
            <View style={styles.receiptTestsSection}>
                <Text style={[styles.receiptSectionTitle]}>
                    {pricing?.isPackage ? 'HEALTH PACKAGE' : 'TESTS CONDUCTED'}
                    <Text style={{ fontSize: 7, fontWeight: '700' }}>
                        {' '}({validTests.length} items)
                    </Text>
                </Text>

                <View style={styles.receiptTableHeader}>
                    <Text style={[styles.receiptTableHeaderText, { flex: 0.5 }]}>#</Text>
                    <Text style={[styles.receiptTableHeaderText, { flex: 3 }]}>Test Name</Text>
                    <Text style={[styles.receiptTableHeaderText, { flex: 1.5, textAlign: 'center' }]}>Report Time</Text>
                    <Text style={[styles.receiptTableHeaderText, { flex: 1.5, textAlign: 'right' }]}>Amount</Text>
                </View>


                {validTests.map((test, index) => (
                    <View key={index} style={[styles.receiptTestRow,]}>
                        <Text style={[styles.receiptTestCell, { flex: 0.5 }]}>{index + 1}</Text>
                        <Text
                            style={[styles.receiptTestCell, { flex: 3 }]}
                            wrap
                        >
                            {test.testName || test.name}
                        </Text>
                        {test?.timeRequired ? (
                            <Text style={[styles.receiptTestCell, { flex: 1.5, textAlign: 'center', fontSize: 7 }]}>
                                {test?.timeRequired || "-"}
                            </Text>
                        ) : null}
                        <Text style={[styles.receiptTestCell, { flex: 1.5, textAlign: 'right' }]}>
                            {pricing.isPackage || test.isFromPackage ? '-' : formatCurrency(test.price)}
                        </Text>
                    </View>
                ))}
            </View>

            {/* ========== TOTALS ========== */}
            <View style={[styles.receiptTotalsSection]}>
                <View style={styles.receiptRow}>
                    <Text style={styles.receiptLabel}>Subtotal:</Text>
                    <Text style={styles.receiptValue}>{formatCurrency(pricing.subtotal)}</Text>
                </View>

                {pricing.discountAmount > 0 && (
                    <View style={styles.receiptRow}>
                        <Text style={[styles.receiptLabel, { color: 'black' }]}>Discount:</Text>
                        <Text style={[styles.receiptValue, { color: 'black' }]}>
                            {invoice?.discountType === 'fixed'
                                ? `-${formatCurrency(invoice?.fixedDiscount || 0)}`
                                : `${invoice?.discount || 0}%`
                            }
                        </Text>
                    </View>
                )}

                <View style={styles.receiptDivider} />

                <View style={[styles.receiptRow, { marginTop: 4 }]}>
                    <Text style={[styles.receiptLabel, { fontSize: 8 }]}>TOTAL AMOUNT:</Text>
                    <Text style={[styles.receiptValue, { fontSize: 8, fontWeight: 800 }]}>
                        {formatCurrency(pricing.total)}
                    </Text>
                </View>

                {invoice?.paymentStatus === "Partially Paid" && (
                    <>
                        <View style={styles.receiptDivider} />
                        <View style={styles.receiptRow}>
                            <Text style={{ fontSize: 7.5, color: "green" }}>Paid:</Text>
                            <Text style={{ fontSize: 7.5, color: "green" }}>
                                {formatCurrency(invoice?.paidAmount || 0)}
                            </Text>
                        </View>
                        <View style={styles.receiptRow}>
                            <Text style={{ fontSize: 7.5, color: "red", fontWeight: 700 }}> Due:</Text>
                            <Text style={{ fontSize: 7.5, color: "red", fontWeight: 700 }}>
                                {formatCurrency(Math.max(pricing.total - (invoice?.paidAmount || 0), 0))}
                            </Text>
                        </View>
                    </>
                )}
            </View>

            {/* ========== QR CODE ========== */}
            {qrCodeBase64 && (
                <View style={[styles.receiptQrSection]}>
                    <Text style={[styles.receiptLabel, { textAlign: 'center', marginBottom: 4 }]}>
                        Scan for Online Report
                    </Text>
                    <View style={styles.receiptQrContainer}>
                        <View style={styles.receiptQrBox}>
                            <Image src={qrCodeBase64} style={{ width: 50, height: 50 }} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 8 }}>
                            <Text style={{ fontSize: 7.5, fontWeight: 700 }}>Login Credentials</Text>
                            <Text style={{ fontSize: 7.5 }}>URL: {baseUrl}/patient-login</Text>
                            <Text style={{ fontSize: 7.5 }}>ID: {patient?.patientId}</Text>
                            <Text style={{ fontSize: 7.5 }}>PIN: {accessPin}</Text>
                        </View>
                    </View>
                </View>
            )}

            {/* ========== COMPACT FOOTER (OPTION 1) ========== */}
            <View style={{
                marginTop: 8,
                paddingTop: 6,
                borderTopWidth: 1,
                borderTopColor: '#e2e8f0',
            }}>

                {/* Print Info */}
                {/* <View style={{ marginTop: 6 }}> */}
                <Text style={{ fontSize: 6 }}>
                    Printed By: {props.printedBy || "System"}
                </Text>
                <Text style={{ fontSize: 6 }}>
                    Printed At: {formatDateTime(props.printedAt || new Date())}
                </Text>
                {/* </View> */}

                <View style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                }}>
                    <Text style={{ fontSize: 5, color: '#000000' }}>
                        Thank you for your visit!
                    </Text>

                    <Image
                        src={NurrixLogoBase64}
                        style={{ width: 20, height: 20, opacity: 0.8 }}
                    />

                    <Text style={{ fontSize: 7, color: '#000000' }}>
                        Powered by LabFlow360
                    </Text>
                </View>
            </View>
        </Page>
    );
}

/* ================= A4 HALF CONTENT ================= */

function renderA4HalfContent(
    chunk: any[],
    copyType: "patient" | "lab",
    pageIndex: number,
    totalPages: number,
    props: InvoicePDFProps
) {
    const {
        patient,
        invoice,
        pricing,
        branding,
        formatCurrency,
        formatDate,
        formatDateTime,
        qrCodeBase64,
        accessPin,
        baseUrl,
        logoBase64,
    } = props;

    const reportFormat = branding?.letterheadFormat || "labflow";
    const { Header, Footer } =
        formatRegistry[reportFormat as keyof typeof formatRegistry] || formatRegistry.labflow;

    return (
        <View style={{ position: "relative", minHeight: "100%" }}>
            <Text style={styles.copyLabel}>
                {copyType === "patient" ? "PATIENT COPY" : "LAB COPY"}
                {totalPages > 1 ? ` - Page ${pageIndex + 1} of ${totalPages}` : ""}
            </Text>

            <View style={{ paddingBottom: 36 }}>
                <Header
                    data={{
                        ...branding,
                        labName: branding?.name,
                        name: branding?.name,
                        logoUrl: logoBase64 || branding?.logoUrl,
                        isInvoice: true,
                    }}
                    theme={{
                        themeColor: branding?.themeColor,
                        accentColor: branding?.accentColor,
                    }}
                    compact
                />

                {invoice?.paymentStatus !== "Paid" ? (
                    <Text style={[styles.watermark, { fontSize: 28 }]}>
                        {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
                    </Text>
                ) : null}

                {/* Patient meta */}
                <View style={[styles.section, { marginBottom: 8 }]}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>PID: {patient.patientId}</Text>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>Name: {patient.fullName}</Text>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>
                            Age/Gender: {patient?.age || calculateAge(getPatientDob(patient)) || "-"}/{patient.gender}
                        </Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ fontSize: 8 }}>Invoice: {invoice?.invoiceNumber || "N/A"}</Text>
                        <Text style={{ fontSize: 8 }}>Date: {formatDate(invoice?.createdAt || new Date())}</Text>
                        <Text style={{ fontSize: 8 }}>Contact: {patient.contactNumber}</Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        {props.sampleCollectionType && (
                            <Text style={{ fontSize: 8, marginTop: 2 }}>
                                <Text style={{ fontWeight: 700 }}>Sample Collected : </Text>
                                {props.sampleCollectionType}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Tests table */}
                <View style={styles.section}>
                    <Text style={{ fontSize: 10, fontWeight: 700, marginBottom: 4 }}>
                        {pricing.isPackage ? `Health Package: ${invoice?.packageName}` : `Tests Conducted (${chunk.length})`}
                    </Text>

                    <View style={styles.tableHeader}>
                        <Text style={{ flex: 0.5, fontWeight: 700, fontSize: 8 }}>#</Text>
                        <Text style={{ flex: 4, fontWeight: 700, fontSize: 8 }}>Test Name</Text>
                        <Text style={{ flex: 1.5, textAlign: "center", fontWeight: 700, fontSize: 8 }}>Report Time</Text>
                        {copyType === "patient" ? (
                            <Text style={{ flex: 1.5, textAlign: "right", fontWeight: 700, fontSize: 8 }}>Amount</Text>
                        ) : null}
                    </View>

                    {chunk.map((test, i) => (
                        <View key={i} style={styles.tableRow}>
                            <Text style={{ flex: 0.5, fontSize: 8 }}>{i + 1}</Text>
                            <Text style={{ flex: 4, fontSize: 8 }}>{test.testName || test.name}</Text>
                            {test.timeRequired ? (
                                <Text style={{ flex: 1.5, textAlign: "center", fontSize: 7 }}>{test.timeRequired || "-"}</Text>
                            ) : null}
                            {copyType === "patient" ? (
                                <Text style={{ flex: 1.5, textAlign: "right", fontSize: 8 }}>
                                    {pricing.isPackage || test.isFromPackage ? "-" : formatCurrency(test.price)}
                                </Text>
                            ) : null}
                        </View>
                    ))}
                </View>

                {/* Totals only on last page + patient copy */}
                {pageIndex === totalPages - 1 && copyType === "patient" ? (
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <View style={styles.row}>
                            <Text style={{ fontWeight: 700, fontSize: 9 }}>
                                {pricing.isPackage ? "Package Price:" : "Subtotal:"}
                            </Text>
                            <Text style={{ fontSize: 9 }}>{formatCurrency(pricing.subtotal)}</Text>
                        </View>

                        {!pricing.isPackage && pricing.discountAmount > 0 ? (
                            <View style={styles.row}>
                                <Text style={{ fontSize: 9 }}>Discount:</Text>
                                <Text style={{ fontSize: 9 }}>
                                    {invoice?.discountType === "fixed"
                                        ? formatCurrency(invoice?.fixedDiscount || 0)
                                        : `${invoice?.discount || 0}%`}
                                </Text>
                            </View>
                        ) : null}

                        <View style={[styles.amountBox, { padding: 6 }]}>
                            <View style={styles.row}>
                                <Text style={[styles.bold, { fontSize: 10 }]}>Total Amount:</Text>
                                <Text style={[styles.bold, { fontSize: 10 }]}>{formatCurrency(pricing.total)}</Text>
                            </View>

                            {invoice?.paymentStatus === "Partially Paid" ? (
                                <>
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: 8 }}>Paid Amount:</Text>
                                        <Text style={{ fontSize: 8 }}>{formatCurrency(invoice?.paidAmount || 0)}</Text>
                                    </View>
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: 8 }}>Due Amount:</Text>
                                        <Text style={{ color: "red", fontWeight: 700, fontSize: 8 }}>
                                            {formatCurrency(Math.max(pricing.total - (invoice?.paidAmount || 0), 0))}
                                        </Text>
                                    </View>
                                </>
                            ) : null}
                        </View>
                    </View>
                ) : null}

                {/* QR only on last page + patient copy */}
                {pageIndex === totalPages - 1 && copyType === "patient" && qrCodeBase64 ? (
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <View style={styles.qrContainer}>
                            <View
                                style={{
                                    backgroundColor: "#fff",
                                    padding: 3,
                                    borderWidth: 1,
                                    borderColor: "#cbd5e1",
                                    borderRadius: 2,
                                    marginRight: 6,
                                }}
                            >
                                <Image src={qrCodeBase64} style={{ width: 50, height: 50 }} />
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 7, marginBottom: 1, fontWeight: 700 }}>Login Credentials:</Text>
                                <Text style={{ fontSize: 7, marginBottom: 1 }}>URL: {baseUrl}/patient-login</Text>
                                <Text style={{ fontSize: 7, marginBottom: 1 }}>ID: {patient.patientId}</Text>
                                <Text style={{ fontSize: 7 }}>PIN: {accessPin}</Text>
                            </View>
                        </View>
                    </View>
                ) : null}

                {/* Print Info */}
                <View style={{ marginTop: 4 }}>
                    <Text style={{ fontSize: 6 }}>
                        Printed By: {props.printedBy || "System"}
                    </Text>
                    <Text style={{ fontSize: 6 }}>
                        Printed At: {formatDateTime(props.printedAt || new Date())}
                    </Text>
                </View>

                {/* Nurrix mark */}
                <View style={{ alignItems: "flex-end", marginTop: 8 }}>
                    <Image src={NurrixLogoBase64} style={{ width: 30, height: 30 }} />
                </View>
            </View>

            <View style={styles.a4HalfFooter}>
                <Footer
                    data={{ ...branding, isInvoice: true }}
                    theme={{ themeColor: branding?.themeColor, accentColor: branding?.accentColor }}
                    compact
                />
            </View>
        </View>
    );
}

/* ================= REGULAR A4/A5 CONTENT ================= */

function renderRegularContent(chunk: any[], pageIndex: number, totalPages: number, props: InvoicePDFProps) {
    const {
        patient,
        invoice,
        pricing,
        branding,
        formatCurrency,
        formatDate,
        formatDateTime,
        qrCodeBase64,
        accessPin,
        baseUrl,
        logoBase64,
        layout,
    } = props;

    const isA5 = layout === "A5";

    const reportFormat = branding?.letterheadFormat || "labflow";
    const { Header, Footer } =
        formatRegistry[reportFormat as keyof typeof formatRegistry] || formatRegistry.labflow;

    return (
        <View style={styles.regularPageContainer}>
            <View style={styles.regularContent}>
                <Header
                    data={{
                        ...branding,
                        labName: branding?.name,
                        name: branding?.name,
                        logoUrl: logoBase64 || branding?.logoUrl,
                        isInvoice: true,
                    }}
                    theme={{ themeColor: branding?.themeColor, accentColor: branding?.accentColor }}
                    compact={isA5}
                />

                {invoice?.paymentStatus !== "Paid" ? (
                    <Text style={[styles.watermark, { fontSize: isA5 ? 28 : 42 }]}>
                        {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
                    </Text>
                ) : null}

                {/* Client info */}
                <View style={styles.section}>
                    <Text style={{ fontSize: isA5 ? 12 : 14, fontWeight: 700, marginBottom: 6 }}>Client Information</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                        {[
                            ["Patient ID", patient.patientId],
                            ["Name", patient.fullName],
                            ["Age/Gender", `${patient?.age || calculateAge(getPatientDob(patient)) || "-"}/${patient.gender}`],
                            ["Contact", patient.contactNumber],
                            ["Date", formatDate(invoice?.createdAt || new Date())],
                            ["Invoice #", invoice?.invoiceNumber || "N/A"],
                            ["Reference #", invoice?.referenceId || "N/A"],
                            ...(props.sampleCollectionType
                                ? [["Sample Collected:", props.sampleCollectionType]]
                                : []
                            ),
                        ].map(([label, value], idx) => (
                            <View
                                key={idx}
                                style={{
                                    width: isA5 ? "50%" : "33.33%",
                                    marginBottom: 4,
                                }}
                            >
                                <Text style={{ fontSize: isA5 ? 9 : 10 }}>
                                    <Text style={{ fontWeight: 700 }}>{label}:</Text> {String(value ?? "")}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Tests table */}
                <View style={styles.section}>
                    <Text style={{ fontSize: isA5 ? 12 : 14, fontWeight: 700, marginBottom: 6 }}>
                        {pricing.isPackage
                            ? `Health Package: ${invoice?.packageName} (${chunk.length} tests)`
                            : `Tests Conducted (${chunk.length})`}
                    </Text>

                    <View style={styles.tableHeader}>
                        <Text style={{ flex: 0.5, fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>#</Text>
                        <Text style={{ flex: 4, fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>Test Name</Text>
                        <Text style={{ flex: 1.5, textAlign: "center", fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>Report Time</Text>
                        <Text style={{ flex: 1.5, textAlign: "right", fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>Amount</Text>
                    </View>

                    {chunk.map((test, i) => (
                        <View key={i} style={styles.tableRow}>
                            <Text style={{ flex: 0.5, fontSize: isA5 ? 9 : 10 }}>{i + 1}</Text>
                            <Text style={{ flex: 4, fontSize: isA5 ? 9 : 10 }}>{test.testName || test.name}</Text>
                            {test.timeRequired ? (
                                <Text style={{ flex: 1.5, textAlign: "center", fontSize: isA5 ? 8 : 9 }}>{test.timeRequired || "-"}</Text>
                            ) : null}
                            <Text style={{ flex: 1.5, textAlign: "right", fontSize: isA5 ? 9 : 10 }}>
                                {pricing.isPackage || test.isFromPackage ? "-" : formatCurrency(test.price)}
                            </Text>
                        </View>
                    ))}
                </View>

                {/* Totals only on last page */}
                {pageIndex === totalPages - 1 ? (
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <View style={styles.row}>
                            <Text style={{ fontWeight: 700, fontSize: isA5 ? 10 : 11 }}>
                                {pricing.isPackage ? "Package Price:" : "Subtotal:"}
                            </Text>
                            <Text style={{ fontSize: isA5 ? 10 : 11 }}>{formatCurrency(pricing.subtotal)}</Text>
                        </View>

                        {!pricing.isPackage && pricing.discountAmount > 0 ? (
                            <View style={styles.row}>
                                <Text style={{ fontWeight: 700, fontSize: isA5 ? 10 : 11 }}>Discount:</Text>
                                <Text style={{ fontSize: isA5 ? 10 : 11 }}>
                                    {invoice?.discountType === "fixed"
                                        ? formatCurrency(invoice?.fixedDiscount || 0)
                                        : `${invoice?.discount || 0}%`}
                                </Text>
                            </View>
                        ) : null}

                        <View style={styles.amountBox}>
                            <View style={styles.row}>
                                <Text style={[styles.bold, { fontSize: isA5 ? 11 : 12 }]}>Total Amount:</Text>
                                <Text style={[styles.bold, { fontSize: isA5 ? 11 : 12 }]}>{formatCurrency(pricing.total)}</Text>
                            </View>

                            {invoice?.paymentStatus === "Partially Paid" ? (
                                <>
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: isA5 ? 9 : 10 }}>Paid Amount:</Text>
                                        <Text style={{ fontSize: isA5 ? 9 : 10 }}>{formatCurrency(invoice?.paidAmount || 0)}</Text>
                                    </View>
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: isA5 ? 9 : 10 }}>Due Amount:</Text>
                                        <Text style={{ color: "red", fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>
                                            {formatCurrency(Math.max(pricing.total - (invoice?.paidAmount || 0), 0))}
                                        </Text>
                                    </View>
                                </>
                            ) : null}
                        </View>
                    </View>
                ) : null}

                {/* QR only on last page */}
                {pageIndex === totalPages - 1 && qrCodeBase64 ? (
                    <View style={[styles.section, { marginTop: 12 }]}>
                        <Text style={{ fontSize: isA5 ? 11 : 12, fontWeight: 700, textAlign: "center", marginBottom: 4 }}>
                            Online Report Access
                        </Text>

                        <View style={styles.qrContainer}>
                            <View
                                style={{
                                    backgroundColor: "#fff",
                                    padding: 3,
                                    borderWidth: 1,
                                    borderColor: "#cbd5e1",
                                    borderRadius: 3,
                                    marginRight: isA5 ? 8 : 10,
                                }}
                            >
                                <Image src={qrCodeBase64} style={{ width: isA5 ? 60 : 70, height: isA5 ? 60 : 70 }} />
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 2, fontWeight: 700 }}>Login Credentials:</Text>
                                <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 1 }}>URL: {baseUrl}/patient-login</Text>
                                <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 1 }}>Login ID: {patient.patientId}</Text>
                                <Text style={{ fontSize: isA5 ? 8 : 9 }}>PIN: {accessPin}</Text>
                                <Text style={{ fontSize: isA5 ? 7 : 8, marginTop: 3, fontStyle: "italic" }}>Scan QR or visit URL</Text>
                            </View>
                        </View>
                    </View>
                ) : null}

                {/* Print Info */}
                {/* <View style={{ marginTop: 4 }}> */}
                <Text style={{ fontSize: 6 }}>
                    Printed By: {props.printedBy || "System"}
                </Text>
                <Text style={{ fontSize: 6 }}>
                    Printed At: {formatDateTime(props.printedAt || new Date())}
                </Text>
                {/* </View> */}

                {/* Nurrix mark */}
                <View style={{ alignItems: "flex-end", marginTop: 10 }}>
                    <Image src={NurrixLogoBase64} style={{ width: isA5 ? 35 : 45, height: isA5 ? 35 : 45 }} />
                </View>
            </View>

            <View style={styles.regularFooter}>
                <Footer
                    data={{ ...branding, isInvoice: true }}
                    theme={{ themeColor: branding?.themeColor, accentColor: branding?.accentColor }}
                    compact={isA5}
                />
            </View>
        </View>
    );
}

/* ================= MAIN COMPONENT ================= */

const InvoicePDF: React.FC<InvoicePDFProps> = (props) => {
    const { layout = "A4Half", hideLabCopy = false, tests } = props;

    const validTests = getValidTests(tests);

    // ✅ 80mm receipt - special handling
    if (layout === "80mm") {
        return (
            <Document>
                <Receipt80mm {...props} />
            </Document>
        );
    }

    const testsPerPage =
        layout === "A4" ? 20 :
            layout === "A5" ? 12 :
                15; // A4Half default

    const testsChunks: any[][] = [];
    for (let i = 0; i < validTests.length; i += testsPerPage) {
        testsChunks.push(validTests.slice(i, i + testsPerPage));
    }

    return (
        <Document>
            {testsChunks.map((chunk, pageIndex) => (
                <Page
                    key={pageIndex}
                    size={layout === "A4Half" ? "A4" : layout}
                    orientation={layout === "A4Half" ? "landscape" : "portrait"}
                    style={layout === "A4Half" ? styles.a4HalfPage : styles.regularPage}
                >
                    {layout === "A4Half" ? (
                        <View style={styles.halfContainer}>
                            {/* Patient copy */}
                            <View style={hideLabCopy ? styles.fullPage : styles.halfPage}>
                                {renderA4HalfContent(chunk, "patient", pageIndex, testsChunks.length, props)}
                            </View>

                            {/* Lab copy */}
                            {!hideLabCopy ? (
                                <View style={[styles.halfPage, { borderRightWidth: 0 }]}>
                                    {renderA4HalfContent(chunk, "lab", pageIndex, testsChunks.length, props)}
                                </View>
                            ) : null}
                        </View>
                    ) : (
                        renderRegularContent(chunk, pageIndex, testsChunks.length, { ...props, layout })
                    )}
                </Page>
            ))}
        </Document>
    );
};

export default InvoicePDF;