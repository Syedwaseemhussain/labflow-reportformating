import React from "react";
import { Text, View, Image, StyleSheet } from "@react-pdf/renderer";

// Page layout constants
const PAGE_MARGIN_HORIZONTAL = 30;
const FOOTER_HEIGHT = 40;

const styles = StyleSheet.create({
    page: {
        padding: 10,
        fontSize: 10,
        paddingTop: 4,
        paddingBottom: FOOTER_HEIGHT,
        paddingLeft: PAGE_MARGIN_HORIZONTAL,
        paddingRight: PAGE_MARGIN_HORIZONTAL,
        fontFamily: "LiberationSans",
        position: "relative",
        backgroundColor: "#fff",
    },

    // ✅ HEADER SECTION
    headerContainer: {
        width: "100%",
        borderBottom: "1 solid #d1d5db",
        paddingBottom: 8,
        marginBottom: 8,
    },

    headerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        width: "100%",
    },

    logo: {
        width: 80,
        height: 80,
        marginRight: 15,
    },

    // ✅ LAB NAME SECTION
    nameSection: {
        flex: 1,
    },
    englishName: {
        fontSize: 26,
        fontWeight: "bold",
        color: "#1e295b",
    },
    urduName: {
        fontSize: 24,
        fontFamily: "NotoNaskhArabic",
        color: "#1e295b",
        textAlign: "right",
        direction: "rtl",
    },

    dualStripContainer: {
        marginTop: 3,
        marginBottom: 6,
    },
    blueBar: {
        backgroundColor: "#1e295b",
        textAlign: "center",
        paddingVertical: 3,
    },
    taglineText: {
        color: "#ffffff",
        fontSize: 9,
        fontWeight: "bold",
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    grayBar: {
        height: 3,
        backgroundColor: "#9ca3af",
    },

    // ✅ ADDRESS + CONTACT
    addressText: {
        fontSize: 8,
        color: "#000000ff",
        marginTop: 3,
    },

    // ✅ REGISTRATION BADGE
    registrationBadge: {
        backgroundColor: "#9ca3af",
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 4,
        alignSelf: "flex-end",
        marginTop: 40,
    },
    registrationText: {
        fontSize: 8,
        color: "#ffffff",
        fontWeight: "bold",
    },

    // ✅ FOOTER SECTION
    footer: {
        position: "absolute",
        bottom: 0,
        left: PAGE_MARGIN_HORIZONTAL,
        right: PAGE_MARGIN_HORIZONTAL,
        height: FOOTER_HEIGHT,
        borderTop: "1 solid #e5e7eb",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 4,
    },
    disclaimer: {
        fontSize: 6,
        color: "#ffffff",
        backgroundColor: "#000000",
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: 6,
        textTransform: "uppercase",
        fontWeight: "bold",
        marginBottom: 3,
    },
    footerNote: {
        fontSize: 8,
        color: "#666666",
        fontStyle: "italic",
    },
    pageNumber: {
        position: "absolute",
        fontSize: 8,
        bottom: 8,
        right: 0,
        color: "#999999",
    },
});

interface SimpleFormatPDFProps {
    data: {
        name: string;
        nameUrdu?: string;
        tagline?: string;
        address: string;
        city?: string;
        contact: string;
        email?: string;
        logoUrl?: string;
        themeColor?: string;
        accentColor?: string;
        showEnglishName?: boolean;
        showUrduName?: boolean;
        showClinicRegOnReport?: boolean;
        clinicRegNumber?: string;
        footerNote?: string;
        legalDisclaimer?: string;
        showLegalDisclaimer?: boolean;
    };
    theme?: any;
}

export const SimpleFormatHeader = ({
    data,
    theme,
}: {
    data: SimpleFormatPDFProps["data"];
    theme?: any;
}) => {
    const themeColor = data.themeColor || "#1e295b";
    const accentColor = data.accentColor || "#9ca3af";

    const showBoth =
        (data.showEnglishName ?? true) &&
        (data.showUrduName ?? false) &&
        data.nameUrdu;
    const showUrduOnly =
        !(data.showEnglishName ?? true) &&
        (data.showUrduName ?? false) &&
        data.nameUrdu;

    // ✅ SIMPLE CONDITION: Invoice par registration HIDE karo
    const shouldShowRegistration = !data?.isInvoice && data?.showClinicRegOnReport && data?.clinicRegNumber;



    return (
        <View style={styles.headerContainer} fixed>
            <View style={styles.headerRow}>
                {/* ✅ Logo */}
                {data.logoUrl && <Image src={data.logoUrl} style={styles.logo} />}

                {/* ✅ Lab Names & Details */}
                <View style={styles.nameSection}>
                    {showBoth ? (
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                            <Text style={[styles.englishName, { color: themeColor }]}>
                                {data.name}
                            </Text>
                            <Text style={[styles.urduName, { color: themeColor }]}>
                                {data.nameUrdu}
                            </Text>
                        </View>
                    ) : showUrduOnly ? (
                        <Text style={[styles.urduName, { color: themeColor }]}>
                            {data.nameUrdu}
                        </Text>
                    ) : (
                        <Text style={[styles.englishName, { color: themeColor }]}>
                            {data.name}
                        </Text>
                    )}

                    {/* ✅ Tagline Dual Bar */}
                    <View style={styles.dualStripContainer}>
                        <View style={[styles.blueBar, { backgroundColor: themeColor }]}>
                            <Text style={styles.taglineText}>
                                {data.tagline || "IMAGING & LAB SERVICES"}
                            </Text>
                        </View>
                        <View style={[styles.grayBar, { backgroundColor: accentColor }]} />
                    </View>

                    {/* ✅ Address + Contact */}
                    <Text style={styles.addressText}>
                        {data.address}
                        {data.city ? `, ${data.city}` : ""}
                    </Text>
                    <Text style={styles.addressText}>
                        {data.contact} {data.email ? `• ${data.email}` : ""}
                    </Text>
                </View>

                {/* ✅ Registration Badge */}
                {shouldShowRegistration && (
                    <View style={[styles.registrationBadge, { backgroundColor: accentColor }]}>
                        <Text style={styles.registrationText}>
                            Reg #: {data.clinicRegNumber}
                        </Text>
                    </View>
                )}
            </View>
        </View>
    );
};

// ✅ Footer (unchanged but styled consistently)
export const SimpleFormatFooter = ({
    data,
}: {
    data: SimpleFormatPDFProps["data"];
}) => {


    // ✅ SIMPLE CONDITIONS: Invoice par disclaimer HIDE karo
    const shouldShowDisclaimer = !data?.isInvoice && data?.showLegalDisclaimer && data?.legalDisclaimer;

    // ✅ Invoice par footer note bhi HIDE karo (optional - agar chahein toh true rakhein)
    const shouldShowFooterNote = !data?.isInvoice && data?.footerNote;

    return (
        <View style={styles.footer} fixed>
            {shouldShowDisclaimer && (
                <Text style={styles.disclaimer}>
                    {data.legalDisclaimer?.toUpperCase()}
                </Text>
            )}
            {shouldShowFooterNote && (
                <Text style={styles.footerNote}>
                    {data.footerNote}
                </Text>
            )}

            {/* Page Number */}
            <Text
                style={styles.pageNumber}
                render={({ pageNumber, totalPages }) =>
                    `Page ${pageNumber} of ${totalPages}`
                }
                fixed
            />
        </View>
    );
};

// ✅ Export Default
export default {
    Header: SimpleFormatHeader,
    Footer: SimpleFormatFooter,
};
