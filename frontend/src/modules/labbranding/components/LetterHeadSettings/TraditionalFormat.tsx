// src/modules/labbranding/components/TraditionalFormat.tsx
import React from "react";

interface TraditionalProps {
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

const TraditionalFormat: React.FC<TraditionalProps> = ({ data }) => {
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
                <div className="px-5 pt-4 pb-3 border-b border-gray-300">
                    <div className="grid grid-cols-3 items-center relative">

                        {/* LEFT – Address / Contact */}
                        <div className="text-left leading-tight ">
                            {/* LAB NAME – PROMINENT */}
                            <div
                                className="font-extrabold uppercase tracking-wide"
                                style={{
                                    fontSize: "18px",
                                    color: theme,
                                    lineHeight: "1.2",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {data.labName}
                            </div>

                            {/* Address & Contact */}
                            <div className="text-[11px] text-gray-800" style={{ color: accent }}>
                                {/* ✅ FIXED: data.city pass kiya */}
                                {formatAddressLines(data.address, data.city).map((line, idx) => (
                                    <div key={idx}>{line}</div>
                                ))}
                                <div>{data.contact}</div>
                                {data.email && <div>{data.email}</div>}
                            </div>
                        </div>

                        {/* CENTER – MAIN LOGO */}
                        <div className="flex flex-col items-center justify-center text-center">
                            <img
                                src={data.logoUrl || "/default-logo.png"}
                                alt="Lab Logo"
                                className="h-24 w-24 object-contain mb-2"
                            />

                            {data.tagline && (
                                <div
                                    className="text-[12px] font-semibold tracking-wide"
                                    style={{ color: theme, whiteSpace: "nowrap", }}
                                >
                                    {data.tagline}
                                </div>
                            )}
                        </div>

                        {/* RIGHT – Affiliated Logo & Registration Number*/}
                        <div className="flex flex-col items-end justify-start gap-2 min-w-[120px]">
                            {/* Affiliated Logo (optional) */}
                            {data.affiliatedlogoUrl && (
                                <img
                                    src={data.affiliatedlogoUrl}
                                    alt="Affiliated Authority"
                                    className="h-12 object-contain"
                                />
                            )}

                            {/* Registration Number (always same place) */}
                            {data.showClinicReg && data.clinicRegNumber && (
                                <div
                                    className="px-3 py-1 rounded-full text-[11px] font-semibold border"
                                    style={{
                                        borderColor: theme,
                                        color: "#ffffff",
                                        backgroundColor: accent,
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    Reg #: <span className="font-bold">{data.clinicRegNumber}</span>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* Thin theme line */}
                    <div
                        className="mt-3 h-[2px] w-full"
                        style={{ backgroundColor: theme }}
                    />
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
                </div>
            </div>
        </div >
    );
};

export default TraditionalFormat;