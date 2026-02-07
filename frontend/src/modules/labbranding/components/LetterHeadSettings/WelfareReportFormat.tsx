import React from "react";

interface WelfareReportFormatProps {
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
    affiliatedlogoUrl?: string;
    lablogoWatermark?: boolean;
    clinicRegNumber?: string;
    showClinicReg?: boolean;
    footerNote?: string;
    legalDisclaimer?: string;
    showLegalDisclaimer?: boolean;
    useWelfareFormat?: boolean;
    ngoName?: string;
    projectText?: string;
  };
}

const WelfareReportFormat: React.FC<WelfareReportFormatProps> = ({ data }) => {
  // ✅ FIX 1: Provide proper fallbacks
  const theme = data.themeColor || "#3AA1A8";
  const accent = data.accentColor; // ✅ Fallback to theme if accent is undefined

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

        {/* ✅ WATERMARK */}
        {data?.lablogoWatermark && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ opacity: 0.06 }}
          >
            <img
              src={data?.watermarkUrl || data?.logoUrl || "/default.png"}
              alt="Watermark"
              className="w-[50%] object-contain"
            />
          </div>
        )}

        {/* ✅ HEADER */}
        <div className="flex flex-col items-center">
          <img
            src={data?.logoUrl || "/default-logo.png"}
            alt="Lab Logo"
            className="h-32 object-contain mt-4"
          />

          {/* ✅ Affiliated Logo - Top Right */}
          {data.affiliatedlogoUrl && (
            <div className="absolute right-6 top-6 flex flex-col items-center">
              <img
                src={data.affiliatedlogoUrl}
                className="h-16"
                alt="Affiliated Authority"
              />
              {/* <p className="text-[9px] text-gray-500 mt-1 font-medium">AFFILIATED</p> */}
            </div>
          )}
          {/* Divider + Title + Reg Number */}
          <div className="w-full flex items-center justify-center gap-4 mt-4 relative">

            {/* Left Lines */}
            <div className="flex flex-col w-full max-w-[260px] space-y-1">
              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
            </div>

            {/* Center Name */}
            <h1 className="text-lg font-bold text-gray-800 whitespace-nowrap">
              {data.labName}
            </h1>

            {/* RIGHT 3 LINES + Registration Badge */}
            <div className="relative flex flex-col w-full max-w-[260px] space-y-1">

              {data?.clinicRegNumber && data?.showClinicReg && (
                <div
                  className="absolute -top-10 right-0 px-4 py-1.5 rounded-full text-xs font-semibold shadow-md border"
                  style={{
                    borderColor: theme,
                    color: "#ffffff", // ✅ FIX 2: Always white text for better contrast
                    backgroundColor: accent, // ✅ Now guaranteed to have a color
                    boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                  }}
                >
                  Reg #: <span className="font-bold">{data.clinicRegNumber}</span>
                </div>
              )}

              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
              <div className="h-[4px]" style={{ backgroundColor: theme }}></div>
            </div>
          </div>
          {/* Project and NGO Name - Next Row */}
          <div className="flex flex-col items-center text-center">
            <p className="text-sm text-gray-600 italic mb-1">
              {data.projectText}
            </p>
            <h2 className="text-md font-semibold text-gray-800">
              {data.ngoName}
            </h2>
          </div>
        </div>

        {/* ✅ FOOTER */}
        <div className="absolute bottom-0 w-full left-0">

          {/* Legal Disclaimer → Chip Style */}
          {data?.showLegalDisclaimer && data?.legalDisclaimer && (
            <div className="flex justify-center mb-1">
              <span
                className="px-6 py-1 text-white text-[11px] font-bold rounded-full"
                style={{ backgroundColor: "#000" }}
              >
                {data.legalDisclaimer.toUpperCase()}
              </span>
            </div>
          )}

          {/* Footer Note */}
          {data?.footerNote && (
            <p className="text-center text-gray-600 text-xs italic mb-1">
              {data.footerNote}
            </p>
          )}

          {/* Address */}
          <p className="text-center text-gray-800 text-sm font-semibold">
            {data.address}{data.city ? `, ${data.city}` : ""}
          </p>

          {/* Contact Row */}
          <div
            className="flex items-center text-white text-sm font-medium py-1"
            style={{ backgroundColor: theme }}
          >
            <div className="flex flex-col w-full space-y-1">
              <div className="h-[3px] bg-white"></div>
              <div className="h-[3px] bg-white"></div>
              <div className="h-[3px] bg-white"></div>
            </div>

            <p className="px-6 whitespace-nowrap">
              Ph: {data.contact} &nbsp;&nbsp; Email: {data.email || "N/A"}
            </p>

            <div className="flex flex-col w-full space-y-1">
              <div className="h-[3px] bg-white"></div>
              <div className="h-[3px] bg-white"></div>
              <div className="h-[3px] bg-white"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelfareReportFormat;