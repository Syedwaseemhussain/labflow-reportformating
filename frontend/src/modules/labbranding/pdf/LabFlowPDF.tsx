// ✅ src/modules/labbranding/pdf/LabFlowPDF.tsx
import React from "react";
import { Text, View, Image, StyleSheet } from "@react-pdf/renderer";

const PAGE_MARGIN_HORIZONTAL = 30;
const FOOTER_HEIGHT = 40;
const HEADER_SPACE = 175;

const styles = StyleSheet.create({
    // ✅ PAGE STYLES - EXACT SAME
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

    // ✅ HEADER STYLES - EXACT SAME STRUCTURE
    headerContainer: {
        flexDirection: "row",
        alignItems: "flex-start",
        //justifyContent: "space-between",
        marginBottom: 10,
        borderBottom: "1 solid #000000",
        paddingBottom: 5,
        paddingTop: 10,
        width: "100%",
        position: "relative",
    },

    logo: {
        width: 80,
        height: 80,
        marginRight: 15,
        alignSelf: "flex-start",
    },

    affiliatedLogoWrapper: {
        position: "absolute",
        right: 0,
        top: 12,
        width: 70,
        alignItems: "center",
    },

    affiliatedLogoSlot: {
        height: 60,           // 🔒 reserve space for logo
        width: 60,
        alignItems: "center",
        justifyContent: "center",
    },

    affiliatedLogo: {
        width: 60,
        height: 60,
        maxHeight: 60,
        objectFit: "contain",
    },

    headerText: {
        flex: 3,
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
        maxWidth: "100%",
    },
    labNameContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        marginBottom: 3,
    },
    labNameEnglish: {
        fontSize: 26,
        fontWeight: "bold",
        flex: 1,
        textAlign: 'left',
        paddingRight: 10,
    },
    labNameUrdu: {
        fontSize: 24,
        fontWeight: "bold",
        fontFamily: "NotoNaskhArabic",
        flex: 1,
        textAlign: 'right',
        direction: 'rtl',
        paddingLeft: 10,
    },
    labNameSingle: {
        fontSize: 26,
        fontWeight: "bold",

        textAlign: 'left',
        width: '100%',
    },
    tagline: {
        fontSize: 12,
        fontStyle: "italic",
        marginBottom: 3,
        marginTop: 2,
        width: "100%",
    },
    contactText: {
        fontSize: 9,
        color: "#000000ff",
        marginBottom: 1,
        width: "100%",
    },

    // ✅ UNDERLINE
    underline: {
        height: 2,
        marginTop: 4,
        marginBottom: 8,
        borderRadius: 1,
        width: "100%",
    },

    // ✅ CLINIC REGISTRATION - EXACT SAME
    clinicReg: {
        minWidth: 72,              // 👈 IMPORTANT (one-line guarantee)
        paddingVertical: 2,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    clinicRegText: {
        fontSize: 9.5,
        color: "#ffffff",
        fontWeight: "bold",
        textAlign: "center",
    },


    // ✅ FOOTER STYLES - EXACT SAME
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
    disclaimer: {
        fontSize: 6,
        color: "#fcfcfcff",
        fontWeight: "bold",
        textTransform: "uppercase",
        textAlign: "center",
        position: "absolute",
        top: -20, // ✅ Footer line ke upar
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

export const LabFlowHeader = ({ data, theme }: { data: any; theme: any }) => {
    const defaultTheme = {
        themeColor: data.themeColor || "#1e295b",
        accentColor: data.accentColor || "#0f766e",
    };

    const finalTheme = { ...defaultTheme, ...theme };

    // ✅ EXACT SAME LOGIC AS YOUR REQUIREMENT
    const showBoth = data?.showEnglishName && data?.enableUrduSupport && data?.showUrduName && data?.nameUrdu;
    const showUrduOnly = !data?.showEnglishName && data?.enableUrduSupport && data?.showUrduName && data?.nameUrdu;

    const gapBetweenNames = data?.name?.length > 25 || data?.nameUrdu?.length > 20 ? 8 : 2;

    // ✅ SIMPLE CONDITION: Invoice par registration HIDE karo
    const shouldShowRegistration = !data?.isInvoice && data?.showClinicRegOnReport && data?.clinicRegNumber;

    // ✅ SIMPLE CONDITION: Invoice par AffiliatedLogo HIDE karo
    const shouldShowAffiliatedLogo = !data?.isInvoice && data?.showAffiliatedLogo && !!data?.affiliationLogoUrl;


    // ✅ DYNAMIC FONT SIZE FUNCTION - EXACT SAME
    const getDynamicFontSize = (text: string, isUrdu: boolean = false): number => {
        const length = text?.length || 0;
        const baseSize = isUrdu ? 22 : 22;

        if (length > 32) return baseSize - 3;
        if (length > 25) return baseSize - 2;
        if (length > 18) return baseSize - 1;
        if (length < 10) return baseSize + 4;
        return baseSize;
    };

    const englishFontSize = getDynamicFontSize(data?.name, false);
    const urduFontSize = getDynamicFontSize(data?.nameUrdu, true);

    return (

        <View style={styles.headerContainer} fixed>
            {/* Logo */}
            {data?.logoUrl && (
                <Image
                    src={data.logoUrl}
                    style={styles.logo}
                />
            )}

            {/* Lab Names */}
            <View style={styles.headerText}>
                {/*------------- English + Urdu Name-------------- */}
                {data?.name && (
                    <View style={[styles.labNameContainer, { marginBottom: gapBetweenNames }]}>
                        {showBoth ? (
                            // ✅ DONO NAMES KE LIYE IMPROVED LAYOUT
                            <>
                                <Text style={[
                                    styles.labNameEnglish,
                                    {
                                        fontSize: englishFontSize,
                                        color: finalTheme.themeColor,
                                        flex: data?.name?.length > 25 ? 2 : 1
                                    }
                                ]}>
                                    {data.name}
                                </Text>
                                <Text style={[
                                    styles.labNameUrdu,
                                    {
                                        fontSize: urduFontSize,
                                        color: finalTheme.themeColor,
                                        flex: data?.nameUrdu?.length > 15 ? 2 : 1
                                    }
                                ]}>
                                    {data.nameUrdu}
                                </Text>
                                <View style={{
                                    position: 'absolute',
                                    bottom: 1,
                                    left: 0,
                                    right: 0,
                                    height: 2,
                                    backgroundColor: finalTheme.themeColor || '#1e295b',
                                    borderRadius: 1,
                                }} />
                            </>
                        ) : showUrduOnly ? (
                            // ✅ SIRF URDU KE LIYE
                            <Text style={[
                                styles.labNameUrdu,
                                {
                                    fontSize: urduFontSize,
                                    color: finalTheme.themeColor,
                                    textAlign: 'left',
                                    flex: 1
                                }
                            ]}>
                                {data.nameUrdu}
                            </Text>
                        ) : (
                            // ✅ SIRF ENGLISH KE LIYE
                            <Text
                                style={[
                                    styles.labNameEnglish,
                                    {
                                        fontSize: englishFontSize,
                                        color: finalTheme.themeColor,
                                        maxWidth: "95%",
                                    },
                                ]}
                                wrap={false}
                            >
                                {data.name}
                            </Text>
                        )}
                    </View>
                )}

                {/* Underline */}
                {/* ✅ UNDERLINE – only under the lab name area */}
                {/* <View
                    style={{
                        height: 2,
                        backgroundColor: finalTheme.themeColor,
                        width: showBoth || showUrduOnly ? "100%" : "60%", // English-only case = shorter underline
                        marginTop: 4,
                        marginBottom: 8,
                        alignSelf: "flex-start",
                    }}
                /> */}


                {/* Tagline */}
                {data?.tagline && (
                    <Text style={[styles.tagline, { color: finalTheme.themeColor }]}>
                        {data.tagline}
                    </Text>
                )}

                {/* Address + Contact */}
                <Text style={styles.contactText}>
                    {data?.address || "Address"} {data?.city ? `, ${data.city}` : ""}
                </Text>
                /* ✅ REGISTRATION CHIP - Exact same design as your requirement */
                <View
                    style={{
                        width: "100%",
                        marginTop: 2,
                        marginBottom: 2,
                        position: "relative", // Important!
                        minHeight: 14,
                    }}
                >
                    {/* Contact (Left) */}
                    <Text style={styles.contactText}>
                        Contact: {data?.contact || "N/A"}
                        {data?.email && (
                            <Text style={{ fontSize: 8 }}> • Email: {data.email}</Text>
                        )}
                    </Text>
                </View>
            </View>

            {/* ✅ RIGHT SIDE: Affiliation + Registration (locked alignment) */}
            <View style={styles.affiliatedLogoWrapper}>
                <View style={styles.affiliatedLogoSlot}>
                    {/* Affiliation Logo */}
                    {shouldShowAffiliatedLogo && (
                        <Image
                            src={data.affiliationLogoUrl}
                            style={styles.affiliatedLogo}
                        />
                    )}
                </View>

                {/* Registration */}
                {shouldShowRegistration && (
                    <View
                        style={[
                            styles.clinicReg,
                            { backgroundColor: finalTheme.accentColor }
                        ]}
                    >
                        <Text
                            style={styles.clinicRegText}
                            wrap={false}   // ✅ single line guaranteed
                        >
                            Reg#: {data.clinicRegNumber}
                        </Text>
                    </View>
                )}

            </View>
        </View >
    );
};

export const LabFlowFooter = ({ data, theme }: { data: any; theme: any }) => {
    const defaultTheme = {
        themeColor: data.themeColor || "#1e295b",
        accentColor: data.accentColor || "#0f766e",
    };

    const finalTheme = { ...defaultTheme, ...theme };

    // ✅ SIMPLE CONDITIONS: Invoice par disclaimer HIDE karo
    const shouldShowDisclaimer = !data?.isInvoice && data?.showLegalDisclaimer && data?.legalDisclaimer;

    // ✅ Invoice par footer note bhi HIDE karo (optional - agar chahein toh true rakhein)
    const shouldShowFooterNote = !data?.isInvoice && data?.footerNote;

    return (
        // ✅ REMOVE THE EXTRA WRAPPER VIEW - Directly footer style use karein
        <View style={styles.footer} fixed>
            {shouldShowDisclaimer && (
                <Text style={styles.disclaimer}>
                    {data.legalDisclaimer}
                </Text>
            )}

            {shouldShowFooterNote && (
                <Text style={styles.footerNote}>
                    {data.footerNote}
                </Text>
            )}
            {/* Page Number - Footer ke andar */}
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

// ✅ Export for use in your main TestResultPDF component
export default {
    Header: LabFlowHeader,
    Footer: LabFlowFooter,
};