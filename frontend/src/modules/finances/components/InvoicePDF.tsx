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
import { registerPDFFonts } from '@/lib/pdfFonts';
import { LabFlowHeader, LabFlowFooter } from "@/modules/labbranding/pdf/LabFlowPDF";
import { WelfareHeader, WelfareFooter } from "@/modules/labbranding/pdf/WelfarePDF";
import { SimpleFormatHeader, SimpleFormatFooter } from "@/modules/labbranding/pdf/IdcPDF";
import { InvoiceCalculationResult } from "../hooks/invoiceCalculations";

registerPDFFonts();

/* ---------------- TYPES ---------------- */

interface InvoicePDFProps {
    patient: any;
    tests: any[];
    invoice?: any;
    pricing: InvoiceCalculationResult;
    branding?: any;
    accessPin?: string;
    formatCurrency: (n: number) => string;
    formatDate: (d: Date | string) => string;
    layout?: "A4" | "A5" | "receipt" | "A4Half";
    logoBase64?: string | null;
    qrCodeBase64?: string | null;
    baseUrl: string;
}

/* ---------------- STYLES ---------------- */

const styles = StyleSheet.create({
    // A4 HALF STYLES
    a4HalfPage: {
        padding: 10,
        fontSize: 9,
        fontFamily: "Helvetica",
        position: "relative",
        height: "100%",
    },
    a4HalfPageContainer: {
        flex: 1,
        flexDirection: "column",
        height: "100%",
    },
    a4HalfContent: {
        flex: 1,
        marginBottom: 30,
    },
    a4HalfFooter: {
        position: "absolute",
        bottom: 8,
        left: 10,
        right: 10,
        height: 25,
        borderTop: "1pt solid #eee",
        paddingTop: 3,
    },

    // REGULAR LAYOUT STYLES (A4, A5)
    regularPage: {
        padding: 20,
        fontSize: 10,
        fontFamily: "Helvetica",
        position: "relative",
        height: "100%",
    },
    regularPageContainer: {
        flex: 1,
        flexDirection: "column",
        height: "100%",
        position: "relative",
    },
    regularContent: {
        flex: 1,
        marginBottom: 40,
    },
    regularFooter: {
        position: "absolute",
        bottom: 15,
        left: 20,
        right: 20,
        height: 30,
        borderTop: "1pt solid #eee",
        paddingTop: 4,
    },

    // COMMON STYLES
    header: {
        fontSize: 14,
        fontWeight: "bold",
        marginBottom: 8,
        textAlign: "center"
    },
    section: {
        marginBottom: 8
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 4,
    },
    tableHeader: {
        flexDirection: "row",
        borderBottom: 1,
        paddingBottom: 4,
        marginBottom: 4,
        borderBottomColor: '#000',
        borderBottomWidth: 1,
    },
    tableRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 3,
        paddingVertical: 2,
    },
    bold: {
        fontWeight: 700
    },
    amountBox: {
        backgroundColor: "#f5f5f5",
        padding: 8,
        marginTop: 8,
        borderRadius: 4,
        border: "1pt solid #ddd",
    },
    watermark: {
        position: "absolute",
        top: "40%",
        left: "15%",
        right: "15%",
        fontSize: 36,
        color: "red",
        opacity: 0.15,
        transform: "rotate(-25deg)",
        fontWeight: "bold",
        textAlign: "center",
    },
    logo: {
        height: 40,
        marginBottom: 8,
        alignSelf: "center",
    },
    halfPageContainer: {
        flexDirection: "row",
        width: "100%",
        height: "100%",
    },
    halfPage: {
        width: "50%",
        padding: 10,
        borderRight: "1pt dashed #ccc",
        position: "relative",
        minHeight: "100%",
    },
    copyLabel: {
        textAlign: "center",
        fontSize: 11,
        fontWeight: "bold",
        marginBottom: 6,
        backgroundColor: "#f0f0f0",
        padding: 4,
        borderRadius: 3,
    },
});

/* ---------------- COMPONENT ---------------- */

const InvoicePDF: React.FC<InvoicePDFProps> = ({
    patient,
    tests,
    invoice,
    pricing,
    branding,
    formatCurrency,
    formatDate,
    layout = "A4Half",
    qrCodeBase64,
    accessPin,
    baseUrl,
    logoBase64,
}) => {
    // Filter valid tests
    const validTests = tests.filter(
        (t) => (t.status || "").toLowerCase() !== "cancelled"
    );

    // Format registry
    const formatRegistry = {
        labflow: { Header: LabFlowHeader, Footer: LabFlowFooter },
        welfare: { Header: WelfareHeader, Footer: WelfareFooter },
        IDC: { Header: SimpleFormatHeader, Footer: SimpleFormatFooter },
    };

    const reportFormat = branding?.letterheadFormat || "labflow";
    const { Header, Footer } =
        formatRegistry[reportFormat as keyof typeof formatRegistry] || formatRegistry.labflow;

    // Pagination
    const getTestsPerPage = () => {
        switch (layout) {
            case "A4Half": return 15;
            case "A4": return 20;
            case "A5": return 12;
            case "receipt": return 8;
            default: return 15;
        }
    };

    const TESTS_PER_PAGE = getTestsPerPage();
    const testsChunks = [];
    for (let i = 0; i < validTests.length; i += TESTS_PER_PAGE) {
        testsChunks.push(validTests.slice(i, i + TESTS_PER_PAGE));
    }

    const getPageSize = () => {
        switch (layout) {
            case "A5": return "A5";
            case "receipt": return { width: 226.77, height: "auto" };
            case "A4Half": return "A4";
            case "A4":
            default: return "A4";
        }
    };

    // A4 HALF CONTENT
    const renderA4HalfContent = (testsToRender: any[], copyType?: "patient" | "lab", pageIndex?: number) => (
        <View style={styles.a4HalfPageContainer}>
            <Text style={[styles.copyLabel, { fontSize: 10, marginBottom: 6 }]}>
                {copyType === "patient" ? "PATIENT COPY" : "LAB COPY"}
                {testsChunks.length > 1 && ` - Page ${(pageIndex || 0) + 1} of ${testsChunks.length}`}
            </Text>

            <View style={styles.a4HalfContent}>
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
                        accentColor: branding?.accentColor
                    }}
                    compact={true}
                />

                {invoice?.paymentStatus !== "Paid" && (
                    <Text style={[styles.watermark, { fontSize: 28 }]}>
                        {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
                    </Text>
                )}

                {/* Patient Info */}
                <View style={[styles.section, { marginBottom: 8 }]}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>PID: {patient.patientId}</Text>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>Name: {patient.fullName}</Text>
                        <Text style={{ fontSize: 8, fontWeight: 700 }}>
                            Age/Gender: {calculateAge(patient.dateOfBirth)}/{patient.gender}
                        </Text>
                    </View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Text style={{ fontSize: 8 }}>Invoice: {invoice?.invoiceNumber || "N/A"}</Text>
                        <Text style={{ fontSize: 8 }}>Date: {formatDate(invoice?.createdAt || new Date())}</Text>
                        <Text style={{ fontSize: 8 }}>Contact: {patient.contactNumber}</Text>
                    </View>
                </View>

                {/* Tests Table */}
                <View style={styles.section}>
                    <Text style={{ fontSize: 10, fontWeight: "bold", marginBottom: 4 }}>
                        {pricing.isPackage
                            ? `Health Package: ${invoice?.packageName}`
                            : `Tests Conducted (${testsToRender.length})`}
                    </Text>

                    <View style={[styles.tableHeader, { paddingBottom: 3, marginBottom: 3 }]}>
                        <Text style={{ flex: 0.5, fontWeight: 700, fontSize: 8 }}>#</Text>
                        <Text style={{ flex: 5, fontWeight: 700, fontSize: 8 }}>Test Name</Text>
                        {copyType !== "lab" && (
                            <Text style={{ flex: 1.5, textAlign: "right", fontWeight: 700, fontSize: 8 }}>
                                Amount
                            </Text>
                        )}
                    </View>

                    {testsToRender.map((test, i) => (
                        <View key={i} style={[styles.tableRow, { marginBottom: 2, paddingVertical: 1 }]}>
                            <Text style={{ flex: 0.5, fontSize: 8 }}>{i + 1}</Text>
                            <Text style={{ flex: 5, fontSize: 8 }}>{test.name}</Text>
                            {copyType !== "lab" && (
                                <Text style={{ flex: 1.5, textAlign: "right", fontSize: 8 }}>
                                    {pricing.isPackage || test.isFromPackage ? "-" : formatCurrency(test.price)}
                                </Text>
                            )}
                        </View>
                    ))}
                </View>

                {/* Amount Section - Last page only, patient copy only */}
                {pageIndex === testsChunks.length - 1 && copyType !== "lab" && (
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <View style={[styles.row, { marginBottom: 3 }]}>
                            <Text style={{ fontWeight: 700, fontSize: 9 }}>
                                {pricing.isPackage ? "Package Price:" : "Subtotal:"}
                            </Text>
                            <Text style={{ fontSize: 9 }}>{formatCurrency(pricing.subtotal)}</Text>
                        </View>

                        {!pricing.isPackage && pricing.discountAmount > 0 && (
                            <View style={styles.row}>
                                <Text style={{ fontSize: 9 }}>Discount:</Text>
                                <Text style={{ fontSize: 9 }}>
                                    {invoice?.discountType === "fixed"
                                        ? formatCurrency(invoice?.fixedDiscount || 0)  // ✅ Fixed
                                        : `${invoice?.discount}%`                      // ✅ Percentage
                                    }
                                </Text>
                            </View>
                        )}

                        <View style={[styles.amountBox, { padding: 6 }]}>
                            <View style={[styles.row, { marginBottom: 3 }]}>
                                <Text style={[styles.bold, { fontSize: 10 }]}>Total Amount:</Text>
                                <Text style={[styles.bold, { fontSize: 10 }]}>
                                    {formatCurrency(pricing.total)}
                                </Text>
                            </View>

                            {invoice?.paymentStatus === "Partially Paid" && (
                                <>
                                    <View style={[styles.row, { marginBottom: 2 }]}>
                                        <Text style={{ fontSize: 8 }}>Paid Amount:</Text>
                                        <Text style={{ fontSize: 8 }}>{formatCurrency(invoice.paidAmount || 0)}</Text>
                                    </View>
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: 8 }}>Due Amount:</Text>
                                        <Text style={{ color: "red", fontWeight: 700, fontSize: 8 }}>
                                            {formatCurrency(Math.max(pricing.total - (invoice.paidAmount || 0), 0))}
                                        </Text>
                                    </View>
                                </>
                            )}
                        </View>
                    </View>
                )}

                {/* QR Code - last page, patient copy only */}
                {pageIndex === testsChunks.length - 1 && copyType === "patient" && qrCodeBase64 && (
                    <View style={[styles.section, { marginTop: 10 }]}>
                        <Text style={{ fontSize: 9, fontWeight: 700, marginBottom: 4, textAlign: "center" }}>
                            Online Report Access
                        </Text>
                        <View style={{
                            flexDirection: "row",
                            alignItems: "center",
                            border: '1pt solid #3b82f6',
                            backgroundColor: "#f0f9ff",
                            padding: 6,
                            borderRadius: 3,
                            marginHorizontal: 5,
                        }}>
                            <View style={{
                                backgroundColor: "#fff",
                                padding: 3,
                                border: "1pt solid #cbd5e1",
                                borderRadius: 2,
                                marginRight: 6
                            }}>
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
                )}

                {/* Logo */}
                <View style={{ alignItems: "flex-end", marginTop: 8 }}>
                    <Image src={NurrixLogoBase64} style={{ width: 35, height: 35 }} />
                </View>
            </View>

            <View style={styles.a4HalfFooter}>
                <Footer
                    data={{ ...branding, isInvoice: true }}
                    theme={{
                        themeColor: branding?.themeColor,
                        accentColor: branding?.accentColor
                    }}
                    compact={true}
                />
            </View>
        </View>
    );

    // REGULAR LAYOUT CONTENT (A4, A5)
    const renderRegularContent = (testsToRender: any[], pageIndex?: number) => {
        const isA5 = layout === "A5";
        const isReceipt = layout === "receipt";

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
                        theme={{
                            themeColor: branding?.themeColor,
                            accentColor: branding?.accentColor
                        }}
                        compact={isA5 || isReceipt}
                    />

                    {invoice?.paymentStatus !== "Paid" && (
                        <Text style={[styles.watermark, { fontSize: isA5 ? 28 : 42 }]}>
                            {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
                        </Text>
                    )}

                    {/* Patient Information */}
                    <View style={styles.section}>
                        <Text style={[styles.header, {
                            textAlign: "left",
                            fontSize: isA5 ? 12 : 14,
                            marginBottom: 6
                        }]}>
                            Client Information
                        </Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                            {[
                                ["Patient ID", patient.patientId],
                                ["Name", patient.fullName],
                                ["Age/Gender", `${calculateAge(patient.dateOfBirth)}/${patient.gender}`],
                                ["Contact", patient.contactNumber],
                                ["Date", formatDate(invoice?.createdAt || new Date())],
                                ["Invoice #", invoice?.invoiceNumber || "N/A"],
                                ["Reference #", invoice?.referenceId || "N/A"],
                            ].map(([label, value], idx) => (
                                <View key={idx} style={{
                                    width: isA5 ? "50%" : "33.33%",
                                    marginBottom: 4
                                }}>
                                    <Text style={{ fontSize: isA5 ? 9 : 10 }}>
                                        <Text style={{ fontWeight: 700 }}>{label}:</Text> {value}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Tests Table */}
                    <View style={styles.section}>
                        <Text style={[styles.header, {
                            textAlign: "left",
                            fontSize: isA5 ? 12 : 14,
                            marginBottom: 6
                        }]}>
                            {pricing.isPackage
                                ? `Health Package: ${invoice?.packageName} (${testsToRender.length} tests)`
                                : `Tests Conducted (${testsToRender.length})`
                            }
                        </Text>

                        <View style={styles.tableHeader}>
                            <Text style={{ flex: 0.5, fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>#</Text>
                            <Text style={{ flex: 5, fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>Test Name</Text>
                            <Text style={{
                                flex: 1.5,
                                textAlign: "right",
                                fontWeight: 700,
                                fontSize: isA5 ? 9 : 10
                            }}>Amount</Text>
                        </View>

                        {testsToRender.map((test, i) => (
                            <View key={i} style={[styles.tableRow, { marginBottom: 3 }]}>
                                <Text style={{ flex: 0.5, fontSize: isA5 ? 9 : 10 }}>{i + 1}</Text>
                                <Text style={{ flex: 5, fontSize: isA5 ? 9 : 10 }}>{test.name}</Text>
                                <Text style={{
                                    flex: 1.5,
                                    textAlign: "right",
                                    fontSize: isA5 ? 9 : 10
                                }}>
                                    {pricing.isPackage || test.isFromPackage ? "-" : formatCurrency(test.price)}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Amount Section - Last page only */}
                    {pageIndex === testsChunks.length - 1 && (
                        <View style={[styles.section, { marginTop: 10 }]}>
                            <View style={[styles.row, { marginBottom: 4 }]}>
                                <Text style={{ fontWeight: 700, fontSize: isA5 ? 10 : 11 }}>
                                    {pricing.isPackage ? "Package Price:" : "Subtotal:"}
                                </Text>
                                <Text style={{ fontSize: isA5 ? 10 : 11 }}>
                                    {formatCurrency(pricing.subtotal)}
                                </Text>
                            </View>

                            {!pricing.isPackage && pricing.discountAmount > 0 && (
                                <View style={[styles.row, { marginBottom: 4 }]}>
                                    <Text style={{ fontWeight: 700, fontSize: isA5 ? 10 : 11 }}>Discount:</Text>
                                    <Text style={{ fontSize: isA5 ? 10 : 11 }}>
                                        {invoice?.discountType === "fixed"
                                            ? formatCurrency(invoice?.fixedDiscount || 0)  // ✅ Fixed
                                            : `${invoice?.discount}%`                      // ✅ Percentage
                                        }
                                    </Text>
                                </View>
                            )}

                            <View style={[styles.amountBox, { padding: isA5 ? 6 : 8 }]}>
                                <View style={[styles.row, { marginBottom: 4 }]}>
                                    <Text style={[styles.bold, { fontSize: isA5 ? 11 : 12 }]}>Total Amount:</Text>
                                    <Text style={[styles.bold, { fontSize: isA5 ? 11 : 12 }]}>
                                        {formatCurrency(pricing.total)}
                                    </Text>
                                </View>

                                {invoice?.paymentStatus === "Partially Paid" && (
                                    <>
                                        <View style={[styles.row, { marginBottom: 2 }]}>
                                            <Text style={{ fontSize: isA5 ? 9 : 10 }}>Paid Amount:</Text>
                                            <Text style={{ fontSize: isA5 ? 9 : 10 }}>{formatCurrency(invoice.paidAmount || 0)}</Text>
                                        </View>
                                        <View style={styles.row}>
                                            <Text style={{ fontSize: isA5 ? 9 : 10 }}>Due Amount:</Text>
                                            <Text style={{ color: "red", fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>
                                                {formatCurrency(Math.max(pricing.total - (invoice.paidAmount || 0), 0))}
                                            </Text>
                                        </View>
                                    </>
                                )}

                                {invoice?.paymentStatus === "Paid" && (
                                    <View style={styles.row}>
                                        <Text style={{ fontSize: isA5 ? 9 : 10 }}>Status:</Text>
                                        <Text style={{ color: "green", fontWeight: 700, fontSize: isA5 ? 9 : 10 }}>PAID</Text>
                                    </View>
                                )}
                            </View>
                        </View>
                    )}

                    {/* QR Code - last page only */}
                    {pageIndex === testsChunks.length - 1 && qrCodeBase64 && (
                        <View style={[styles.section, { marginTop: 12 }]}>
                            <Text style={{
                                fontSize: isA5 ? 11 : 12,
                                fontWeight: 700,
                                marginBottom: 4,
                                textAlign: "center"
                            }}>
                                Online Report Access
                            </Text>
                            <View style={{
                                flexDirection: "row",
                                alignItems: "flex-start",
                                justifyContent: "center",
                                border: '1pt solid #3b82f6',
                                backgroundColor: "#f0f9ff",
                                padding: isA5 ? 6 : 8,
                                borderRadius: 4
                            }}>
                                <View style={{
                                    backgroundColor: "#fff",
                                    padding: 3,
                                    border: "1pt solid #cbd5e1",
                                    borderRadius: 3,
                                    marginRight: isA5 ? 8 : 10
                                }}>
                                    <Image
                                        src={qrCodeBase64}
                                        style={{ width: isA5 ? 60 : 70, height: isA5 ? 60 : 70 }}
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 2, fontWeight: 700 }}>
                                        Login Credentials:
                                    </Text>
                                    <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 1 }}>
                                        URL: {baseUrl}/patient-login
                                    </Text>
                                    <Text style={{ fontSize: isA5 ? 8 : 9, marginBottom: 1 }}>
                                        Login ID: {patient.patientId}
                                    </Text>
                                    <Text style={{ fontSize: isA5 ? 8 : 9 }}>Password: {accessPin}</Text>
                                    <Text style={{ fontSize: isA5 ? 7 : 8, marginTop: 3, fontStyle: "italic" }}>
                                        Scan QR or visit URL
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {/* Logo */}
                    <View style={{ alignItems: "flex-end", marginTop: 10 }}>
                        <Image
                            src={NurrixLogoBase64}
                            style={{ width: isA5 ? 35 : 45, height: isA5 ? 35 : 45 }}
                        />
                    </View>
                </View>

                <View style={styles.regularFooter}>
                    <Footer
                        data={{ ...branding, isInvoice: true }}
                        theme={{
                            themeColor: branding?.themeColor,
                            accentColor: branding?.accentColor
                        }}
                        compact={isA5 || isReceipt}
                    />
                </View>
            </View>
        );
    };

    /* ---------- RENDER ---------- */
    return (
        <Document>
            {layout === "A4Half" ? (
                testsChunks.map((chunk, pageIndex) => (
                    <Page
                        key={pageIndex}
                        size="A4"
                        orientation="landscape"
                        style={styles.a4HalfPage}
                    >
                        <View style={styles.halfPageContainer}>
                            <View style={styles.halfPage}>
                                {renderA4HalfContent(chunk, "patient", pageIndex)}
                            </View>
                            <View style={[styles.halfPage, { borderRight: "none", paddingLeft: 12 }]}>
                                {renderA4HalfContent(chunk, "lab", pageIndex)}
                            </View>
                        </View>
                    </Page>
                ))
            ) : (
                testsChunks.map((chunk, pageIndex) => (
                    <Page
                        key={pageIndex}
                        size={getPageSize()}
                        style={styles.regularPage}
                    >
                        {renderRegularContent(chunk, pageIndex)}
                    </Page>
                ))
            )}
        </Document>
    );
};

export default InvoicePDF;