// 📁 WelfarePDFFormat.tsx

import { Page, Text, View, Image } from "@react-pdf/renderer";
import { SharedContent } from "../SharedContent";
import { styles } from "../commonStyles"; // Ensure this file has page, footer, etc.

export const WelfarePDF = ({
    result,
    previousResults,
    branding,
    doctors,
    qrImage,
}) => {
    const theme = branding?.themeColor || "#3AA1A8";

    return (
        <Page style={styles.page} wrap>
            {/* ✅ HEADER */}
            <View
                style={{
                    flexDirection: "column",
                    alignItems: "center",
                    paddingBottom: 10,
                }}
                fixed
            >
                {/* Logo */}
                {branding?.logoUrl && (
                    <Image
                        src={branding.logoUrl}
                        style={{ width: 70, height: 70, marginBottom: 5 }}
                    />
                )}

                {/* Divider + Name Row */}
                <View style={{ width: "100%", marginTop: 5 }}>
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                        }}
                    >
                        <View style={{ width: "25%", height: 3, backgroundColor: theme }} />
                        <Text style={{ fontSize: 18, fontWeight: "bold", textAlign: "center" }}>
                            {branding?.name}
                        </Text>
                        <View style={{ width: "25%", height: 3, backgroundColor: theme }} />
                    </View>

                    {/* Urdu Name (optional) */}
                    {branding?.showUrduName && branding?.nameUrdu && (
                        <Text
                            style={{
                                fontFamily: "NotoNaskhArabic",
                                fontSize: 17,
                                textAlign: "center",
                                marginTop: 3,
                            }}
                        >
                            {branding.nameUrdu}
                        </Text>
                    )}
                </View>

                {/* Registration Badge */}
                {branding?.clinicRegNumber && branding?.showClinicRegOnReport && (
                    <View
                        style={{
                            position: "absolute",
                            right: 20,
                            top: 5,
                            border: `1 solid ${theme}`,
                            paddingVertical: 3,
                            paddingHorizontal: 8,
                            borderRadius: 4,
                        }}
                    >
                        <Text style={{ fontSize: 8, color: theme }}>
                            Reg #: {branding.clinicRegNumber}
                        </Text>
                    </View>
                )}
            </View>

            {/* ✅ MAIN CONTENT */}
            <SharedContent
                result={result}
                previousResults={previousResults}
                branding={branding}
                qrImage={qrImage}
            />

            {/* ✅ FOOTER */}
            <View style={styles.footer} fixed>
                {/* Disclaimer */}
                {branding?.showLegalDisclaimer && (
                    <Text
                        style={{
                            backgroundColor: "#000",
                            color: "#fff",
                            fontSize: 7,
                            padding: 3,
                            textAlign: "center",
                            borderRadius: 4,
                            marginBottom: 4,
                        }}
                    >
                        {branding.legalDisclaimer?.toUpperCase()}
                    </Text>
                )}

                {/* Footer Note */}
                {branding?.footerNote && (
                    <Text style={{ fontSize: 9, textAlign: "center", marginBottom: 4 }}>
                        {branding.footerNote}
                    </Text>
                )}

                {/* Address + Contact */}
                <Text style={{ fontSize: 9, textAlign: "center" }}>
                    {branding.address}
                    {branding.city ? `, ${branding.city}` : ""}
                </Text>
                <Text style={{ fontSize: 9, textAlign: "center" }}>
                    Ph: {branding.contact} | Email: {branding.email || "N/A"}
                </Text>
            </View>
        </Page>
    );
};
