// src/modules/labbranding/components/LabFlowLegacyFormat.tsx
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
        lablogoWatermark?: boolean;

        affiliatedlogoUrl?: string;

        // Toggles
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
        footerNote?: string;
        poweredBy?: string;
        legalDisclaimer?: string;
        showLegalDisclaimer?: boolean;
    };
}

const LabFlowLegacyFormat: React.FC<LabFlowLegacyProps> = ({ data }) => {
    const theme = data.themeColor || "#1e295b"; // Default LabFlow blue
    const accent = data.accentColor || "#0f766e";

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
                        <div className="shrink-0 mt-1">
                            <img
                                src={data.logoUrl || "/default-logo.png"}
                                alt="Logo"
                                className="h-24 w-24 object-contain drop-shadow-md"
                            />
                        </div>

                        {/* Lab Names / Urdu / Address */}
                        <div className="flex-1">
                            {showBoth ? (
                                <div className="flex items-center justify-between gap-4">
                                    <h1 className="font-bold" style={{ fontSize: 22, color: theme }}>
                                        {data.labName}
                                    </h1>
                                    <h1
                                        className="font-bold urdu-font text-right"
                                        style={{ fontSize: 22, color: theme, direction: "rtl" }}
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
                                <h1 className="font-bold" style={{ fontSize: 24, color: theme }}>
                                    {data.labName}
                                </h1>
                            )}

                            {/* Underline */}
                            {/* <div className="h-0.5 mt-1 mb-2" style={{ backgroundColor: theme }} /> */}

                            {/* Tagline */}
                            {data.tagline && (
                                <p
                                    className="text-sm italic font-semibold"
                                    style={{ color: theme, letterSpacing: "0.5px" }}
                                >
                                    {data.tagline}
                                </p>
                            )}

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

                        {/* ✅ Registration Chip */}
                        {data.showClinicReg && data.clinicRegNumber && (
                            <div
                                className="absolute right-0 top-20 px-3 py-1.5 rounded-full text-[11px] font-semibold shadow-sm border"
                                style={{
                                    color: theme,
                                    borderColor: theme,
                                    backgroundColor: accent,
                                }}
                            >
                                Reg #: <span className="font-bold">{data.clinicRegNumber}</span>
                            </div>
                        )}
                    </div>
                </div>

                {data?.lablogoWatermark && (
                    <div
                        className="absolute inset-0 flex items-center justify-center pointer-events-none"
                        style={{ opacity: 0.06 }}
                    >
                        <img
                            src={data?.logoUrl || "/default.png"}
                            alt="Watermark"
                            className="w-[50%] object-contain"
                        />
                    </div>
                )}

                {/* ✅ FOOTER */}
                <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-300 text-center text-xs bg-white">
                    {data.showLegalDisclaimer && data.legalDisclaimer && (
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
                <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: theme }} />
                <div className="absolute bottom-0 left-0 w-full h-1" style={{ backgroundColor: theme }} />
            </div>
        </div >
    );
};

export default LabFlowLegacyFormat;
