import React from 'react';
import { Text, View, Image, StyleSheet } from '@react-pdf/renderer';
import { registerPDFFonts, PDF_FONTS } from "@/lib/pdfFonts";
import { stabilizeUrduLineForRender } from "../utils/Letterheadconfig";

// Register fonts once — idempotent (guarded by fontsRegistered flag in pdfFonts.ts)
registerPDFFonts();

// ============================================================
// CONSTANTS
// ============================================================

const PAGE_MARGIN_HORIZONTAL = 30;
const PAGE_MARGIN_VERTICAL = 15;
const FOOTER_HEIGHT = 40;
const HEADER_HEIGHT = 125;

// ============================================================
// STYLESHEET - FIXED & OPTIMIZED
// ============================================================

const styles = StyleSheet.create({
    // ===== PAGE SETUP =====
    page: {
        padding: 10,
        fontSize: 10,
        paddingTop: 4,
        paddingBottom: FOOTER_HEIGHT,
        paddingLeft: PAGE_MARGIN_HORIZONTAL,
        paddingRight: PAGE_MARGIN_HORIZONTAL,
        fontFamily: 'Helvetica',
        position: "relative",
        backgroundColor: '#ffffff',
    },
    // ===== HEADER CONTAINER (3-Column Layout) =====
    headerContainer: {
        //width: '100%',
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: 2,
        paddingBottom: 2,
    },

    // ===== LEFT COLUMN (40%) - LAB INFORMATION =====
    leftColumn: {
        flex: 1,
        paddingRight: 12,
        paddingTop: 5,
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
    },

    labNameContainer: {
        marginBottom: 4,
        width: '100%',
    },

    labName: {
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 12,
        marginBottom: 2,
        lineHeight: 1.2,
    },

    labNameUrdu: {
        fontFamily: PDF_FONTS.urduPrimary, // "NotoNaskhArabic" — bold variant registered
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1e6b3d',
        textAlign: 'right',               // Urdu is always RTL
        // NO direction:"rtl" — Yoga/react-pdf clips glyph ink with direction:rtl
        width: '100%',
        marginTop: 2,
        marginBottom: 2,
        lineHeight: 1.7,                  // unitless multiplier, not pixels
    },

    addressBlock: {
        width: '100%',
        marginTop: 3,
    },

    addressText: {
        fontSize: 9.5,
        lineHeight: 1.4,
        marginBottom: 1.5,
    },

    contactText: {
        fontSize: 9.5,
        lineHeight: 1.3,
        marginBottom: 0.5,
    },

    // ===== CENTER COLUMN (20%) - MAIN LOGO =====
    centerColumn: {
        flex: 0.8,
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingHorizontal: 8,
        paddingTop: 5,
    },

    mainLogo: {
        width: 90,
        height: 90,
        marginBottom: 4,
    },

    taglineContainer: {
        width: 240,
    },

    tagline: {
        fontSize: 8,
        textAlign: 'center',
        lineHeight: 1.3,
        fontWeight: 'bold',
        fontFamily: 'Helvetica',
        paddingHorizontal: 4,
    },

    // ===== RIGHT COLUMN (40%) - AFFILIATED LOGOS =====
    rightColumn: {
        flex: 1,
        paddingLeft: 12,
        alignItems: 'flex-end',
        justifyContent: 'flex-start',
    },

    affiliatedLogoWrapper: {
        position: "absolute",
        right: 15,
        top: 12,
        width: 70,
        alignItems: "center",
    },

    affiliatedLogoSlot: {
        height: 60,
        width: 90,
        alignItems: "center",
        justifyContent: "center",
    },

    affiliatedLogo: {
        maxHeight: 60,
        maxWidth: 90,
        objectFit: "contain",
    },

    // ===== REGISTRATION BADGE =====
    registrationBadge: {
        paddingVertical: 3,
        paddingHorizontal: 8,
        borderWidth: 1.5,
        borderRadius: 3,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f9fafb',
        minWidth: 85,
    },

    registrationText: {
        fontSize: 7,
        fontWeight: 'bold',
        color: '#1e295b',
        textAlign: 'center',
    },

    // ===== DIVIDER LINE (Full Width) =====
    dividerLine: {
        width: '100%',
        height: 2,
        backgroundColor: '#1e6b3d',
        marginTop: 0,
        marginBottom: 12,
    },

    // ===== CONTENT AREA =====
    contentArea: {
        flex: 1,
        minHeight: 300,
    },

    // ===== FOOTER (FIXED POSITION) =====
    footer: {
        position: "absolute",
        left: 20,
        right: 20,
        bottom: 0,
        height: FOOTER_HEIGHT,
        textAlign: "center",
        fontSize: 9,
        color: "#666",
        borderTop: "1 solid #eee",
        paddingTop: 6,
        backgroundColor: "#fff",

    },

    legalDisclaimer: {
        fontSize: 6,
        color: "#fcfcfcff",
        fontWeight: "bold",
        textTransform: "uppercase",
        textAlign: "center",
        position: "absolute",
        top: -10, // ✅ Footer line ke upar
        left: "50%",
        transform: "translateX(-50%)",
        backgroundColor: "#010101ff",
        borderRadius: 2,
        paddingVertical: 2,
        paddingHorizontal: 8,
        zIndex: 10,
    },

    footerNote: {
        fontSize: 9,
        color: "#666",
        marginBottom: 2,
    },

    pageNumber: {
        position: "absolute",
        fontSize: 9,
        bottom: 9,
        right: 20,
        color: "#AAA",
    },
});

// ============================================================
// TYPE DEFINITIONS
// ============================================================

interface LabReportData {
    // Lab Identity
    labName: string;
    labNameUrdu?: string;
    tagline?: string;

    // Location
    address: string;
    city?: string;
    contact: string;
    email?: string;

    // Assets
    logoUrl?: string;
    affiliatedLogoUrl?: string;

    // Display Options
    showEnglishName?: boolean;
    showUrduName?: boolean;
    enableUrduSupport?: boolean;

    // Colors
    themeColor?: string;
    accentColor?: string;

    // Registration
    clinicRegNumber?: string;
    showClinicReg?: boolean;

    // Footer
    showLegalDisclaimer?: boolean;
    legalDisclaimer?: string;
    footerNote?: string;

    // Conditional Display
    isInvoice?: boolean;
}

interface HeaderProps {
    data: LabReportData;
    theme?: {
        themeColor?: string;
        accentColor?: string;
    };
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

/**
 * Dynamically adjust font size based on text length
 */
const getDynamicFontSize = (
    text: string,
    isUrdu: boolean = false
): number => {
    const length = text?.length || 0;
    const baseSize = isUrdu ? 14 : 16;

    if (length > 32) return baseSize - 2;
    if (length > 25) return baseSize - 1;
    if (length < 10) return baseSize + 2;
    return baseSize;
};

// Helper function mein add karo (line ~260 ke around):
const formatAddressLines = (address: string, city?: string) => {
    if (!address || address.trim() === "") return ["N/A"];

    // 1. Get clean address
    let cleanAddress = address.trim();

    // 2. Remove duplicate city if present at end
    if (city && city.trim() !== "") {
        const cityTrimmed = city.trim();
        const cityPattern = new RegExp(`,\\s*${cityTrimmed}$`, 'i');
        cleanAddress = cleanAddress.replace(cityPattern, '');
    }

    // 3. Normalize
    cleanAddress = cleanAddress
        .replace(/\s*,\s*/g, ", ")
        .replace(/,\s*,/g, ",")
        .replace(/\s+/g, " ")
        .trim();

    // 4. Split by commas
    let lines = cleanAddress
        .split(",")
        .map(line => line.trim())
        .filter(line => line !== "");

    // 5. Add city at the end (if provided and not duplicate)
    if (city && city.trim() !== "") {
        const cityLower = city.trim().toLowerCase();
        const cityExists = lines.some(line =>
            line.toLowerCase().includes(cityLower)
        );

        if (!cityExists && lines.length > 0) {
            lines[lines.length - 1] = `${lines[lines.length - 1]}, ${city.trim()}`;
        }
    }

    return lines;
};

// ============================================================
// HEADER COMPONENT
// ============================================================

export const TraditionalHeader = ({ data, theme }: { data: any; theme: any }) => {

    // ===== THEME CONFIGURATION =====
    const finalTheme = {
        themeColor: theme.themeColor || data.themeColor || '#1e6b3d',
        accentColor: theme.accentColor || data.accentColor || '#0f766e',
    };

    // ===== LANGUAGE LOGIC =====
    const showBoth =
        data.showEnglishName &&
        data.enableUrduSupport &&
        data.showUrduName &&
        data.labNameUrdu;

    const showUrduOnly =
        !data.showEnglishName &&
        data.enableUrduSupport &&
        data.showUrduName &&
        data.labNameUrdu;

    // ===== CONDITIONAL DISPLAY =====

    // ✅ SIMPLE CONDITION: Invoice par registration HIDE karo
    const shouldShowRegistration = !data?.isInvoice && data?.showClinicRegOnReport && data?.clinicRegNumber;

    // ✅ SIMPLE CONDITION: Invoice par AffiliatedLogo HIDE karo
    const shouldShowAffiliatedLogo = !data?.isInvoice && data?.showAffiliatedLogo && !!data?.affiliationLogoUrl;

    return (
        <View>
            {/* ===== HEADER (FIXED - stays on every page) ===== */}
            <View style={styles.headerContainer} fixed>
                {/* LEFT COLUMN: Lab Information */}
                <View style={styles.leftColumn}>
                    {/* Lab Name Section */}
                    {data.labName && (
                        <View style={styles.labNameContainer}>
                            {showBoth ? (
                                <>
                                    <Text
                                        style={[
                                            styles.labName,
                                            { fontSize: getDynamicFontSize(data.labName, false) },
                                            { color: finalTheme.themeColor },
                                        ]}
                                    >
                                        {data.labName}
                                    </Text>
                                    {data.labNameUrdu && (
                                        // width:"100%" View prevents Yoga from shrinking to intrinsic
                                        // advance width, which clips RTL glyph ink on the left edge.
                                        <View style={{ width: "100%" }}>
                                            <Text
                                                style={[
                                                    styles.labNameUrdu,
                                                    { fontSize: getDynamicFontSize(data.labNameUrdu, true) },
                                                    { color: finalTheme.themeColor },
                                                ]}
                                            >
                                                {stabilizeUrduLineForRender(data.labNameUrdu)}
                                            </Text>
                                        </View>
                                    )}
                                </>
                            ) : showUrduOnly ? (
                                <View style={{ width: "100%" }}>
                                    <Text
                                        style={[
                                            styles.labNameUrdu,
                                            { fontSize: getDynamicFontSize(data.labNameUrdu, true) },
                                            { color: finalTheme.themeColor },
                                        ]}
                                    >
                                        {stabilizeUrduLineForRender(data.labNameUrdu)}
                                    </Text>
                                </View>
                            ) : (
                                <Text
                                    style={[
                                        styles.labName,
                                        { fontSize: getDynamicFontSize(data.labName, false) },
                                        { color: finalTheme.themeColor },
                                    ]}
                                >
                                    {data.labName}
                                </Text>
                            )}
                        </View>
                    )}

                    {/* Address Block */}
                    <View style={styles.addressBlock}>
                        {/* Formatted Address Lines */}
                        {formatAddressLines(data.address, data.city).map((line, idx) => (
                            <Text
                                key={idx}
                                style={[
                                    styles.addressText,
                                    { color: finalTheme.accentColor },
                                ]}
                            >
                                {line}
                            </Text>
                        ))}

                        {/* Contact */}
                        <Text style={[styles.contactText, { color: finalTheme.accentColor }]}>
                            {data.contact}
                        </Text>

                        {/* Email */}
                        {data.email && (
                            <Text style={[styles.contactText, { color: finalTheme.accentColor }]}>
                                {data.email}
                            </Text>
                        )}
                    </View>
                </View>

                {/* CENTER COLUMN: Main Logo + Tagline */}
                <View style={styles.centerColumn}>
                    {data.logoUrl && (
                        <Image src={data.logoUrl} style={styles.mainLogo} />
                    )}
                    {data.tagline && (
                        <View style={styles.taglineContainer}>
                            <Text
                                style={[
                                    styles.tagline,
                                    { color: finalTheme.themeColor },
                                ]}
                                wrap={false}
                            >
                                {data.tagline}
                            </Text>
                        </View>
                    )}
                </View>

                {/* RIGHT COLUMN: Affiliated Logos + Registration */}
                <View style={styles.rightColumn}>
                    <View style={styles.affiliatedLogoWrapper}>
                        {/* Affiliated Logos */}
                        <View style={styles.affiliatedLogoSlot}>
                            {shouldShowAffiliatedLogo && (
                                <Image
                                    src={data.affiliationLogoUrl}
                                    style={styles.affiliatedLogo}
                                />
                            )}
                        </View>
                        {/* Registration Badge */}
                        {shouldShowRegistration && (
                            <View
                                style={[
                                    styles.registrationBadge,
                                    { borderColor: finalTheme.accentColor },
                                ]}
                            >
                                <Text style={[styles.registrationText]}>
                                    Reg#: {data.clinicRegNumber}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>

            {/* ===== DIVIDER LINE (Full Width) ===== */}
            <View
                style={[
                    styles.dividerLine,
                    { backgroundColor: finalTheme.themeColor },
                ]}
            />
        </View>
    );
};

// ============================================================
// FOOTER COMPONENT
// ============================================================

export const TraditionalFooter = ({ data, theme }: { data: any; theme: any }) => {

    const finalTheme = {
        themeColor: theme?.themeColor || data.themeColor || '#1e6b3d',
        accentColor: theme?.accentColor || data.accentColor || '#0f766e',
    };

    const shouldShowDisclaimer =
        !data.isInvoice && data.showLegalDisclaimer && data.legalDisclaimer;
    const shouldShowFooterNote = !data.isInvoice && data.footerNote;

    return (
        <View style={styles.footer} fixed>
            {/* Footer Content Wrapper */}

            {/* Legal Disclaimer */}
            {shouldShowDisclaimer && (
                <Text style={styles.legalDisclaimer}>
                    {data.legalDisclaimer}
                </Text>
            )}

            {/* Footer Note */}
            {shouldShowFooterNote && (
                <Text style={styles.footerNote}>{data.footerNote}</Text>
            )}

            {/* Page Number (Bottom Right) */}
            <Text
                style={styles.pageNumber}
                render={({ pageNumber, totalPages }) =>
                    `Page ${pageNumber} of ${totalPages}`
                }
            />
        </View>
    );
};

// ============================================================
// EXPORT
// ============================================================

export default {
    Header: TraditionalHeader,
    Footer: TraditionalFooter,
    styles,
};