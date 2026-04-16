// PDF header styles and logic extract for letterhead customization

// LabFlow Signature Format Styles (Extracted from PDF)
export const LABFLOW_HEADER_STYLES = {
    header: {
        flexDirection: "row" as const,
        alignItems: "flex-start" as const,
        justifyContent: "space-between" as const,
        marginBottom: 10,
        borderBottom: "1 solid #000000",
        paddingBottom: 5,
        paddingTop: 10,
        width: "100%",
    },
    logo: {
        width: 70,
        height: 70,
        marginRight: 15,
        alignSelf: "flex-start" as const,
    },

    affiliatedlogo: {
        width: 50,
        height: 50,
        marginRight: 15,
        alignSelf: "flex-end" as const,
    },

    headerTextCol: {
        flex: 3,
        flexDirection: "column" as const,
        justifyContent: "center" as const,
        alignItems: "flex-start" as const,
        maxWidth: "100%",
    },
    labNameContainer: {
        flexDirection: 'row' as const,
        justifyContent: 'space-between' as const,
        alignItems: 'center' as const,
        width: '100%',
        marginBottom: 3,
    },
    labNameEnglish: {
        fontFamily: "LiberationSans",
        fontSize: 26,
        fontWeight: "bold" as const,
        color: "#1e295b",
        flex: 1,
        textAlign: 'left' as const,
        paddingRight: 10,
    },
    labNameUrdu: {
        fontSize: 24,
        fontWeight: "bold" as const,
        color: "#1e295b",
        fontFamily: "NotoNaskhArabic",
        flex: 1,
        textAlign: 'right' as const,
        direction: 'rtl' as const,
        paddingLeft: 10,
    },
    tagline: {
        fontFamily: "LiberationSans",
        fontSize: 12,
        fontStyle: "italic" as const,
        color: "#497ca9",
        marginBottom: 3,
        marginTop: 2,
        width: "100%",
    },
    address: {
        fontFamily: "LiberationSans",
        fontSize: 9,
        color: "#000000ff",
        marginBottom: 1,
        width: "100%",
    },
    contact: {
        fontFamily: "LiberationSans",
        fontSize: 9,
        color: "#000000ff",
        marginBottom: 1,
        width: "100%",
    },
    clinicReg: {
        position: 'absolute' as const,
        top: 12,
        right: 12,
        backgroundColor: "#0f766e",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 4,
        border: "1pt solid #0d6c65",
    },
    clinicRegText: {
        fontSize: 8,
        color: "#ffffff",
        fontWeight: "bold" as const,
        textAlign: "center" as const,
    }
};

// Dynamic font size calculation from PDF
export const getDynamicFontSize = (text: string, isUrdu: boolean = false): number => {
    const length = text?.length || 0;
    const baseSize = isUrdu ? 20 : 20;

    if (length > 25) return baseSize - 4;
    if (length > 20) return baseSize - 2;
    if (length < 10) return baseSize + 4;
    return baseSize;
};

// Format contact information
export const formatContactInfo = (contact: string) => {
    return contact || "Ph: 051-1234567 Email: info@lab.com";
};

// Check if both English and Urdu names should be shown
export const shouldShowBothNames = (branding: any) => {
    return branding?.showEnglishName && branding?.enableUrduSupport && branding?.showUrduName && branding?.nameUrdu;
};

// Check if only Urdu name should be shown
export const shouldShowUrduOnly = (branding: any) => {
    return !branding?.showEnglishName && branding?.enableUrduSupport && branding?.showUrduName && branding?.nameUrdu;
};

// Default branding data
export const DEFAULT_BRANDING = {
    labName: "Your Lab Name",
    labNameUrdu: "آپ کا لیب کا نام",
    tagline: "Quality Diagnostic Services",
    address: "123 Medical Street, Healthcare City",
    city: "Islamabad",
    showAffiliatedLogo: false,
    lablogoWatermark: false,
    contact: "Ph: 051-1234567 Email: info@lab.com",
    showEnglishName: true,
    showUrduName: false,
    enableUrduSupport: false,
    showClinicRegOnReport: false,
    clinicRegNumber: "",
    legalDisclaimer: false,
    showLegalDisclaimer: false,
    footerNote: "This report is electronically generated and does not require signature",
    poweredBy: "LabFlow360",
    themeColor: "#1e295b",
    accentColor: "#0f766e",
    useWelfareFormat: false,
    ngoName: "S & T Welfare Trust",
    projectText: "is a project of",

};
