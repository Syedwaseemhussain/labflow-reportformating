import React from "react";

interface LabFlowLegacyProps {
    data: {
        // Branding Info
        labName: string;
        labNameUrdu?: string;
        tagline?: string;
        address: string;
        city?: string;
        contact: string;
        email?: string;
        logoUrl?: string;

        affiliatedlogoUrl?: string;
        lablogoWatermark?: boolean;

        // Toggles - ✅ CORRECTED PROPERTIES
        showEnglishName?: boolean;
        showUrduName?: boolean;
        // enableUrduSupport removed - not needed

        // Colors
        themeColor?: string;
        accentColor?: string;

        // Registration
        clinicRegNumber?: string;
        showClinicReg?: boolean;

        // Footer
        footerNote?: string;
        poweredBy?: string;
        legalDisclaimer?: string;
        showLegalDisclaimer?: boolean;
    };
}

const LabFlowLegacyFormat: React.FC<LabFlowLegacyProps> = ({ data }) => {
    const theme = data.themeColor || "#1e295b";
    const accent = data.accentColor || "#9ca3af";

    // ✅ FIXED: Urdu name conditions
    const showBoth =
        (data.showEnglishName ?? true) && // Default to true if undefined
        (data.showUrduName ?? false) &&
        data.labNameUrdu;

    const showUrduOnly =
        !(data.showEnglishName ?? true) &&
        (data.showUrduName ?? false) &&
        data.labNameUrdu;

    // ✅ FIXED: Safe access with fallbacks
    const shouldShowWatermark = data.lablogoWatermark ?? false;
    const shouldShowDisclaimer = data.showLegalDisclaimer ?? false;
    const shouldShowClinicReg = data.showClinicReg ?? false;

    return (
        <div className="bg-gray-200 flex justify-center py-4 print:bg-white">
            <div
                className="relative bg-white shadow-lg border mx-auto overflow-hidden no-print-shadow"
                style={{
                    width: "794px",
                    height: "1123px",
                    padding: "20px",
                }}
            >
                {/* ✅ HEADER */}
                <div className="p-5 border-b border-gray-300">
                    <div className="flex items-start gap-4 relative">
                        {/* Logo */}
                        <div className="shrink-0">
                            <img
                                src={data.logoUrl || "/default-logo.png"}
                                alt="Logo"
                                className="h-20 w-auto object-contain drop-shadow-md"
                            />
                        </div>

                        {/* ✅ FIXED: English + Urdu Name Section */}
                        <div className="flex-1">
                            {showBoth ? (
                                <div className="flex items-start justify-between">
                                    {/* English Name */}
                                    <h1
                                        className="font-extrabold tracking-tight"
                                        style={{ fontSize: 22, color: theme }}
                                    >
                                        {data.labName}
                                    </h1>

                                    {/* Urdu Name */}
                                    <h1
                                        className="font-bold urdu-font text-right"
                                        style={{
                                            fontSize: 22,
                                            color: theme,
                                            direction: "rtl",
                                            lineHeight: "1.2",
                                        }}
                                    >
                                        {data.labNameUrdu}
                                    </h1>
                                </div>
                            ) : showUrduOnly ? (
                                <h1
                                    className="font-bold urdu-font text-right"
                                    style={{ fontSize: 22, color: theme, direction: "rtl" }}
                                >
                                    {data.labNameUrdu}
                                </h1>
                            ) : (
                                <h1
                                    className="font-bold tracking-tight"
                                    style={{ fontSize: 24, color: theme }}
                                >
                                    {data.labName}
                                </h1>
                            )}

                            {/* ✅ Dual Strip (Blue + Gray) with tagline */}
                            <div className="w-full mt-[4px] mb-[6px]">
                                {/* Blue bar with tagline */}
                                <div
                                    className="w-full flex items-center justify-center py-[3px]"
                                    style={{ backgroundColor: theme }}
                                >
                                    <p className="text-white text-[11px] font-semibold uppercase tracking-wide">
                                        {data.tagline || "IMAGING & LAB SERVICES"}
                                    </p>
                                </div>
                                {/* Gray accent strip */}
                                <div
                                    className="w-full h-[4px]"
                                    style={{ backgroundColor: accent }}
                                ></div>
                            </div>

                            {/* Address / Contact / Email */}
                            <p className="text-xs text-gray-700">
                                {data.address}
                                {data.city ? `, ${data.city}` : ""}
                            </p>
                            <p className="text-xs text-gray-700">
                                {data.contact} {data.email ? `• ${data.email}` : ""}
                            </p>
                        </div>

                        {/* Affiliated Authority Logo */}
                        {data.affiliatedlogoUrl &&  (
                            <div className="border-l pl-4 border-gray-300">
                                <img
                                    src={data.affiliatedlogoUrl}
                                    className="h-16"
                                    alt="Affiliated Authority"
                                />
                                {/* <p className="text-[10px] text-gray-500 mt-1">Affiliated</p> */}
                            </div>
                        )}

                        {/* ✅ FIXED: Registration Chip */}
                        {shouldShowClinicReg && data.clinicRegNumber && (
                            <div
                                className="absolute right-0 top-20 px-3 py-1.5 rounded-full text-[11px] font-semibold shadow-sm border"
                                style={{
                                    color: "#ffffff", // ✅ White text for better contrast
                                    borderColor: theme,
                                    backgroundColor: accent,
                                }}
                            >
                                Reg #: <span className="font-bold">{data.clinicRegNumber}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* ✅ FIXED: Watermark */}
                {shouldShowWatermark && (
                    <div
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        style={{ opacity: 0.06 }}
                    >
                        <img
                            src={data.logoUrl || "/default.png"}
                            alt="Watermark"
                            className="w-[50%] object-contain"
                        />
                    </div>
                )}

                {/* ✅ FIXED: FOOTER */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-300 text-center text-xs bg-white">
                    {shouldShowDisclaimer && data.legalDisclaimer && (
                        <div className="mb-2">
                            <span className="px-4 py-1 text-white text-[11px] font-bold rounded-full bg-black">
                                {data.legalDisclaimer.toUpperCase()}
                            </span>
                        </div>
                    )}

                    {data.footerNote && <div className="mb-1 italic">{data.footerNote}</div>}

                    {data.poweredBy && (
                        <div className="font-semibold">Powered by: {data.poweredBy}</div>
                    )}
                </div>

                {/* Theme Bars */}
                <div
                    className="absolute top-0 left-0 w-full h-1"
                    style={{ backgroundColor: theme }}
                />
                <div
                    className="absolute bottom-0 left-0 w-full h-1"
                    style={{ backgroundColor: theme }}
                />
            </div>
        </div>
    );
};

export default LabFlowLegacyFormat;