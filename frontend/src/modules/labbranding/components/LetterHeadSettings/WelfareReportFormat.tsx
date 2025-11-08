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
    accentColor?: string,
    watermarkUrl?: string;
    logoUrl?: string;
    lablogoWatermark?: boolean;
    clinicRegNumber?: string;
    showClinicReg?: boolean;
    footerNote?: string;
    legalDisclaimer?: string;
    showLegalDisclaimer?: boolean;
  };
}

const WelfareReportFormat: React.FC<WelfareReportFormatProps> = ({ data }) => {
  const theme = data?.themeColor || "#3AA1A8";
  const accent = data?.accentColor;

  return (
    <div className="bg-gray-200 flex justify-center py-4 print:bg-white">
      <div
        className="relative bg-white shadow-lg border mx-auto overflow-hidden no-print-shadow"
        style={{
          width: "794px", // ✅ A4 width in PX
          height: "1123px", // ✅ A4 height in PX
          padding: "20px", // ✅ Safe margins
        }}
      >

        {/* ✅ WATERMARK */}
        {data?.lablogoWatermark && (
          <div
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
            style={{ opacity: 0.06 }}
          >
            <img
              src={data?.lablogoWatermark || data?.logoUrl || "/default.png"}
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
                    color: theme,
                    backgroundColor: accent || "#fff",
                    //boxShadow: `0 0 6px ${theme}55`, // ✅ soft glowing outline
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
        </div>

        {/* ✅ CONTENT AREA
        <div className="mt-16 px-6">
          <h2 className="text-center text-lg font-bold mb-6">
            MEDICAL TEST REPORT
          </h2>

          <div className="grid grid-cols-2 gap-y-2 text-sm">
            <p><strong>Patient ID:</strong> WF-0001</p>
            <p><strong>Name:</strong> Ali Ahmed</p>
            <p><strong>Age/Gender:</strong> 45 / Male</p>
            <p><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
          </div>
        </div> */}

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
          <div className="flex items-center text-white text-sm font-medium py-1"
            style={{ backgroundColor: theme }}>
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
