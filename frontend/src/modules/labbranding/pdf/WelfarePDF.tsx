// ✅ src/modules/labbranding/pdf/WelfarePDF.tsx
import React from "react";
import { Text, View, Image, StyleSheet } from "@react-pdf/renderer";

const PAGE_MARGIN_HORIZONTAL = 30;
const FOOTER_HEIGHT = 60;
const HEADER_SPACE = 200;

const styles = StyleSheet.create({
    page: {
        padding: 20,
        fontSize: 10,
        paddingBottom: FOOTER_HEIGHT,
        paddingLeft: PAGE_MARGIN_HORIZONTAL,
        paddingRight: PAGE_MARGIN_HORIZONTAL,
        fontFamily: "LiberationSans",
        position: "relative",
        backgroundColor: "#fff",
    },

    // ✅ HEADER STYLES - CENTERED DESIGN
    headerContainer: {
        alignItems: "center",
        marginBottom: 20,
    },
    logo: {
        width: 80,
        height: 80,
    },

    // ✅ TITLE SECTION WITH LINES
    titleSection: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        marginTop: 15,
        position: "relative",
    },
    linesContainer: {
        flex: 1,
        maxWidth: 200,
    },
    line: {
        height: 3,
        marginBottom: 2,
        borderRadius: 1,
    },
    labName: {
        fontSize: 18,
        fontWeight: "bold",
        color: "#1a1a1a",
        marginHorizontal: 15,
        textAlign: "center",
    },

    // ✅ WELFARE PROJECT SECTION
    welfareProjectSection: {
        alignItems: "center",
        marginTop: 8,
        //marginBottom: 10,
    },
    projectText: {
        fontSize: 11,
        color: "#666666",
        fontStyle: "italic",
        marginBottom: 2,
    },
    ngoName: {
        fontSize: 14,
        fontWeight: "semibold",
        color: "#1a1a1a",
    },
    // ✅ REGISTRATION BADGE
    registrationBadge: {
        position: "absolute",
        top: -35,
        right: 0,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: 15,
        borderWidth: 1,
    },
    registrationText: {
        fontSize: 8,
        fontWeight: "bold",
        textAlign: "center",
    },

    // ✅ FOOTER STYLES
    footer: {
        position: "absolute",
        left: PAGE_MARGIN_HORIZONTAL,
        right: PAGE_MARGIN_HORIZONTAL,
        bottom: 0,
        height: FOOTER_HEIGHT,
        alignItems: "center",
        justifyContent: "flex-end",
    },
    disclaimerChip: {
        transform: "translateX(-50%)",
        backgroundColor: "#010101ff",
        borderRadius: 2,
        paddingVertical: 2,
        paddingHorizontal: 8,
        zIndex: 10,
    },
    disclaimerText: {
        fontSize: 6,
        color: "#ffffff",
        fontWeight: "bold",
        textAlign: "center",
        textTransform: "uppercase",
    },
    footerNote: {
        fontSize: 9,
        color: "#666666",
        fontStyle: "italic",
        marginBottom: 4,
        textAlign: "center",
    },
    address: {
        fontSize: 10,
        color: "#1a1a1a",
        fontWeight: "bold",
        marginBottom: 6,
        textAlign: "center",
    },

    // ✅ CONTACT BAR WITH LINES
    contactBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        paddingVertical: 6,
    },
    contactLines: {
        flex: 1,
        maxWidth: 150,
    },
    contactLine: {
        height: 3,
        backgroundColor: "#ffffff",
        marginBottom: 1,
        borderRadius: 1,
    },
    contactText: {
        fontSize: 10,
        color: "#ffffff",
        fontWeight: "bold",
        marginHorizontal: 15,
        textAlign: "center",
    },

    pageNumber: {
        position: "absolute",
        fontSize: 9,
        bottom: 22,
        right: 20,
        color: "#AAA",
    },
});

interface WelfarePDFProps {
    data: {
        labName: string;
        labNameUrdu?: string;
        address: string;
        city: string;
        contact: string;
        email?: string;
        themeColor?: string;
        accentColor?: string;
        watermarkUrl?: string;
        logoUrl?: string;
        lablogoWatermark?: boolean;
        clinicRegNumber?: string;
        showClinicReg?: boolean;
        footerNote?: string;
        legalDisclaimer?: string;
        showLegalDisclaimer?: boolean;
        // ✅ NEW WELFARE FIELDS
        useWelfareFormat?: boolean;
        projectText?: string;
        ngoName?: string;
    };
    theme?: any;
}

export const WelfareHeader = ({ data, theme }: { data: any; theme?: any }) => {
    const defaultTheme = {
        themeColor: data.themeColor || "#1e295b",
        accentColor: data.accentColor || "#0f766e",
    };

    const finalTheme = { ...defaultTheme, ...theme };

    // ✅ SIMPLE CONDITION: Invoice par registration HIDE karo
    const shouldShowRegistration = !data?.isInvoice && data?.showClinicRegOnReport && data?.clinicRegNumber;

    return (
        <View style={styles.headerContainer} fixed>
            {/* Logo */}
            {data?.logoUrl && (
                <Image
                    src={data.logoUrl}
                    style={styles.logo}
                />
            )}

            {/* Title Section with Lines */}
            <View style={styles.titleSection}>
                {/* Left Lines */}
                <View style={styles.linesContainer}>
                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                </View>

                {/* Lab Name */}
                <Text style={styles.labName}>
                    {data?.labName || data?.name}
                </Text>

                {/* Right Lines + Registration */}
                <View style={styles.linesContainer}>
                    {/* Registration Badge */}
                    {/* ✅ Registration - ONLY FOR REPORTS, NOT INVOICES */}
                    {shouldShowRegistration && (
                        <View style={[
                            styles.registrationBadge,
                            {
                                borderColor: finalTheme.themeColor,
                                backgroundColor: finalTheme.accentColor,
                            }
                        ]}>
                            <Text style={[
                                styles.registrationText,
                                { color: "#ffffff" }
                            ]}>
                                Reg #: {data.clinicRegNumber}
                            </Text>
                        </View>
                    )}

                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                    <View style={[styles.line, { backgroundColor: finalTheme.themeColor }]} />
                </View>
            </View>

            {/* ✅ WELFARE PROJECT SECTION - Conditionally Show */}
            {data?.useWelfareFormat && data?.ngoName && (
                <View style={styles.welfareProjectSection}>
                    <Text style={styles.projectText}>
                        {data?.projectText || "a project of"}
                    </Text>
                    <Text style={styles.ngoName}>
                        {data.ngoName}
                    </Text>
                </View>
            )}
        </View>
    );
};

export const WelfareFooter = ({ data, theme }: { data: any; theme?: any }) => {
    const defaultTheme = {
        themeColor: data.themeColor || "#1e295b",
        accentColor: data.accentColor || "#0f766e",
    };

    const finalTheme = { ...defaultTheme, ...theme };

    // ✅ SIMPLE CONDITIONS: Invoice par disclaimer HIDE karo
    const shouldShowDisclaimer = !data?.isInvoice && data?.showLegalDisclaimer && data?.legalDisclaimer;

    // ✅ Invoice par footer note bhi HIDE karo (optional - agar chahein toh true rakhein)
    const shouldShowFooterNote = !data?.isInvoice && data?.footerNote;

    const shouldShowPageNumber = !data?.isInvoice;

    return (
        <View style={styles.footer} fixed>
            {/* Legal Disclaimer Chip */}
            {shouldShowDisclaimer && (
                <View style={styles.disclaimerChip}>
                    <Text style={styles.disclaimerText}>
                        {data.legalDisclaimer}
                    </Text>
                </View>
            )}

            {/* Footer Note */}
            {shouldShowFooterNote && (
                <Text style={styles.footerNote}>
                    {data.footerNote}
                </Text>
            )}

            {/* Page Number - Footer ke andar */}
            {shouldShowPageNumber && (
                <Text
                    style={styles.pageNumber}
                    render={({ pageNumber, totalPages }) =>
                        `Page ${pageNumber} of ${totalPages}`
                    }
                    fixed
                />
            )}

            {/* Address */}
            <Text style={styles.address}>
                {data?.address}{data?.city ? `, ${data.city}` : ""}
            </Text>

            {/* Contact Bar with Lines */}
            <View style={[
                styles.contactBar,
                { backgroundColor: finalTheme.themeColor }
            ]}>
                {/* Left Lines */}
                <View style={styles.contactLines}>
                    <View style={styles.contactLine} />
                    <View style={styles.contactLine} />
                    <View style={styles.contactLine} />
                </View>

                {/* Contact Info */}
                <Text style={styles.contactText}>
                    Ph: {data?.contact} {data?.email ? `  Email: ${data.email}` : ""}
                </Text>

                {/* Right Lines */}
                <View style={styles.contactLines}>
                    <View style={styles.contactLine} />
                    <View style={styles.contactLine} />
                    <View style={styles.contactLine} />
                </View>
            </View>
        </View>
    );
};

// ✅ Main Export
export default {
    Header: WelfareHeader,
    Footer: WelfareFooter,
};