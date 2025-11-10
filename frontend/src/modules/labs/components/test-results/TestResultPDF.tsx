import { useEffect, useState } from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  Image,
} from "@react-pdf/renderer";
import { calculateAge } from "@/lib/utils";
import { useLabFormat } from "@/hooks/useLabFormat";
import { NurrixLogoBase64 } from "@/constants/NurrixLogo";
import { getResultIndicator } from "@/modules/labs/utils/result-utils";
import { htmlToPdfElements } from "@/modules/labs/utils/htmlToPdfElements";
import { useSignatoryDoctors } from "@/hooks/useSignatoryDoctors";
import DejaVuSans from "@/fonts/DejaVuSans.ttf";
import LiberationSansBold from "@/fonts/LiberationSans-Bold.ttf";
import LiberationSansItalic from "@/fonts/LiberationSans-Italic.ttf";
import JameelNooriNastaleeq from "@/fonts/Jameel Noori Nastaleeq Regular.ttf";
import { apiClient } from "@/lib/api";
import QRCode from "qrcode";
import { LabFlowHeader, LabFlowFooter } from "@/modules/labbranding/pdf/LabFlowPDF";
import { WelfareHeader, WelfareFooter } from "@/modules/labbranding/pdf/WelfarePDF";
import { SimpleFormatHeader, SimpleFormatFooter } from "@/modules/labbranding/pdf/IdcPDF";
import { Footer } from "react-day-picker";


// ✅ Fonts register
Font.register({ family: "DejaVu", src: DejaVuSans });
Font.register({
  family: "LiberationSans",
  fonts: [
    { src: LiberationSansItalic, fontStyle: "italic" },
    { src: LiberationSansBold, fontWeight: "bold" },
  ],
});
Font.register({
  family: "JameelNoori",
  src: JameelNooriNastaleeq // ✅ Urdu font register
});

const PAGE_MARGIN_HORIZONTAL = 30;
const HEADER_SPACE = 175;
const FOOTER_HEIGHT = 40;

const styles = StyleSheet.create({
  page: {
    padding: 10,
    fontSize: 10,
    paddingTop: 4,
    paddingBottom: FOOTER_HEIGHT + 30,
    paddingLeft: PAGE_MARGIN_HORIZONTAL,
    paddingRight: PAGE_MARGIN_HORIZONTAL,
    fontFamily: "LiberationSans",
    position: "relative",
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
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
    alignSelf: "flex-start",
  },
  headerTextCol: {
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
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e295b",
    flex: 1,
    textAlign: 'left',
    paddingRight: 10,
  },
  labNameUrdu: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e295b",
    fontFamily: "JameelNoori",
    flex: 1,
    textAlign: 'right',
    direction: 'rtl',
    paddingLeft: 10,
  },
  tagline: {
    fontSize: 12,
    fontStyle: "italic",
    color: "#497ca9",
    marginBottom: 3,
    marginTop: 2,
    width: "100%",
  },
  address: {
    fontSize: 9,
    color: "#000000ff",
    marginBottom: 1,
    width: "100%",
  },
  contact: {
    fontSize: 9,
    color: "#000000ff",
    marginBottom: 1,
    width: "100%",
  },
  clinicReg: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: "#0f766e",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    border: "1pt solid #0d6c65",
    boxShadow: "0 1px 3px rgba(0,0,0,0.2)", // ✅ Subtle shadow for depth
  },
  clinicRegText: {
    fontSize: 8,
    color: "#ffffff",
    fontWeight: "bold",
    textAlign: "center",
    // textDecoration: "none", // ✅ Underline remove
  },

  watermarkCenterLogo: {
    position: "absolute",
    top: "45%",
    left: "40%",
    width: 200,
    opacity: 0.08,
    transform: "translate(-50%, -50%)", // centers based on itself
  },

  section: {
    marginBottom: 5,
    padding: 4,
    border: "1 solid #000000",
    borderRadius: 4,
    backgroundColor: "#f9fbfd",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 2,
    color: "#223366",
    borderBottom: "1 solid #000000",
    paddingBottom: 2,
  },
  patientGrid: {
    flex: 1,
    flexDirection: "column",
    gap: 2,

  },
  patientHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  patientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
    alignItems: "center",
  },
  patientDetails: {
    flex: 1,
  },
  patientColumn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  patientItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
  },
  label: {
    fontWeight: "bold",
    color: "#000000ff",
    fontSize: 9,
    marginRight: 2,
  },
  value: {
    fontSize: 9,
    color: "#000000ff",
    marginLeft: 2,
  },

  qrCodeWrapper: {
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
    border: "1 solid #e2e8f0",
    borderRadius: 6,
    backgroundColor: "#ffffff",
  },
  qrCode: {
    width: 60,
    height: 60,
  },
  qrCodeLabel: {
    fontSize: 6,
    color: '#000000ff',
    textAlign: 'center',
    marginTop: 2,
    fontWeight: 'bold',
  },
  testInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    marginTop: 2,
  },

  // ✅ IMPROVED TABLE STYLES WITH BETTER FOCUS ON CURRENT RESULTS
  table: {
    marginTop: 4,
    border: "1 solid #000000",
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    width: "100%",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #000000",
    minHeight: 22,
    alignItems: "stretch",
  },
  tableRowLast: {
    borderBottom: "none",
  },
  tableHeader: {
    backgroundColor: "#f1f5f9",
    borderBottom: "1 solid #000000",
    minHeight: 28,
  },

  // ✅ BETTER COLUMN WIDTHS - CURRENT RESULTS GET MORE FOCUS
  tableHeaderCell: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#000000ff",
    textAlign: "center",
    paddingVertical: 4,
    // borderRight: "1 solid #000000",
    justifyContent: "center",
    alignItems: "center",
  },

  parameterCell: {
    width: "26%", // ✅ Good width for parameter names
    fontSize: 9,
    fontWeight: "600",
    color: "#000000ff",
    paddingLeft: 6,
    paddingRight: 2,
    paddingVertical: 4,
    textAlign: "left",
    //borderRight: "1 solid #000000",
    justifyContent: "center",
  },

  // ✅ CURRENT RESULTS - MORE PROMINENT
  currentValueCell: {
    width: "18%", // ✅ Increased width for current results
    paddingHorizontal: 2,
    paddingVertical: 4,
    textAlign: "center",
    // borderRight: "1 solid #000000",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc", // ✅ Light background for emphasis
  },

  valueText: {
    fontSize: 11, // ✅ Larger font for current results
    fontWeight: "bold",
    textAlign: "center",
  },

  unitCell: {
    width: "12%",
    paddingHorizontal: 1,
    paddingVertical: 4,
    textAlign: "center",
    // borderRight: "1 solid #000000",
    justifyContent: "center",
    alignItems: "center",
  },

  unitText: {
    fontSize: 8,
    textAlign: "center",
  },

  // ✅ PREVIOUS RESULTS - PRESERVED BUT COMPACT
  previousValueCell: {
    width: "12%",
    paddingHorizontal: 1,
    paddingVertical: 4,
    textAlign: "center",
    //borderRight: "1 solid #000000",
    justifyContent: "center",
    alignItems: "center",
  },

  previousValueText: {
    fontSize: 8,
    textAlign: "center",
    color: "#000000ff", // ✅ Subtle color for previous results
  },

  normalRangeCell: {
    paddingHorizontal: 2,
    paddingVertical: 4,
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },

  normalRangeText: {
    fontSize: 8,
    textAlign: "center",
    color: "#000000ff",
    lineHeight: 1.2,
  },

  previousTestDateHeader: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },

  previousDateText: {
    fontSize: 7,
    textAlign: 'center',
    color: "#030406ff",
    fontWeight: "600",
    marginBottom: 1,
  },

  previousTimeText: {
    fontSize: 6,
    textAlign: 'center',
    color: '#000000ff',
  },

  remarksBlock: {
    marginTop: 6,
    marginBottom: 9,
    fontSize: 9,
    lineHeight: 1.5,
    backgroundColor: "#f5f7fb",
    border: "1 solid #e2e2e2",
    borderRadius: 3,
    padding: 6,
  },

  remarksTitle: {
    fontWeight: "bold",
    fontSize: 10,
    color: "#000000ff",
    marginBottom: 3,
  },

  doctorsRow: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: FOOTER_HEIGHT + 2.5, // ✅ CHANGE: 0 se 35 kar dein
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 30,
    backgroundColor: '#fff', // ✅ ADD: White background
    paddingVertical: 6, // ✅ ADD: Padding
    borderTop: "1 solid #eee", // ✅ ADD: Border for separation
  },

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

  legalDisclaimerBar: {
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

  legalDisclaimerText: {
    fontSize: 6,
    color: "#fcfcfcff",
    fontWeight: "bold",
    textTransform: "uppercase",
    textAlign: "center",
  },

  pageNumber: {
    position: "absolute",
    fontSize: 9,
    bottom: 10,
    right: 20,
    color: "#AAA",
  },

  watermark: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%) rotate(-30deg)",
    fontSize: 36,
    opacity: 0.10,
    fontWeight: "extrabold",
    color: "#222",
  },

  watermarkLogo: {
    position: "absolute",
    right: 25,
    bottom: 35,
    width: 40,
    opacity: 0.85,
  },
});

// ✅ Format Registry (Component ke bahar define karo)
const formatRegistry = {
  labflow: { Header: LabFlowHeader, Footer: LabFlowFooter },
  welfare: { Header: WelfareHeader, Footer: WelfareFooter },
  IDC: { Header: SimpleFormatHeader, Footer: SimpleFormatFooter }
};

// ------------- Normal Ranges Formatting --------------
const formatNormalRange = (range: string): string => {
  if (!range) return "-";

  return range
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s*to\s*/gi, ' - ')
    .replace(/\s*–\s*/g, ' - ')
    .replace(/\s*—\s*/g, ' - ')
    .replace(/,\s*/g, ', ')
    .trim();
};

const formatGenderRanges = (range: string): string => {
  const maleMatch = range.match(/male:?\s*([\d.\-–— to]+)/i);
  const femaleMatch = range.match(/female:?\s*([\d.\-–— to]+)/i);

  let result = '';
  if (maleMatch) {
    result += `Male: ${formatNormalRange(maleMatch[1])}`;
  }
  if (femaleMatch) {
    if (result) result += '\n';
    result += `Female: ${formatNormalRange(femaleMatch[1])}`;
  }
  return result || formatNormalRange(range);
};

// ✅ DYNAMIC COLUMN WIDTH CALCULATION
const calculateColumnWidths = (previousResultsCount: number) => {
  const baseWidths = {
    parameter: "26%",
    currentValue: "18%", // ✅ More space for current results
    unit: "12%",
    previousValue: "12%", // Each previous result column
  };

  const usedPreviousWidth = previousResultsCount * parseFloat(baseWidths.previousValue);
  const remainingWidth = 100 - usedPreviousWidth -
    parseFloat(baseWidths.parameter) -
    parseFloat(baseWidths.currentValue) -
    parseFloat(baseWidths.unit);

  return {
    ...baseWidths,
    normalRange: `${Math.max(20, remainingWidth)}%`,
  };
};

const CenterWatermarkLogo = ({ logo }: { logo: string }) => (
  <Image src={logo} style={styles.watermarkCenterLogo} fixed />
);


// ✅ ENHANCED PARAMETER TABLE WITH ALL FEATURES
const EnhancedParameterTable = ({ result, previousResults = [] }) => {
  const MAX_PREVIOUS_RESULTS = 3; // ✅ Restored to 3
  const { formatDate, formatDateTime } = useLabFormat();

  const previousCount = Math.min(previousResults?.length || 0, MAX_PREVIOUS_RESULTS);
  const columnWidths = calculateColumnWidths(previousCount);

  return (
    <View style={styles.table}>
      {/* Table Header */}
      <View style={[styles.tableRow, styles.tableHeader]}>
        <Text style={[styles.tableHeaderCell, { width: columnWidths.parameter }]}>
          Parameter
        </Text>
        <Text style={[styles.tableHeaderCell, { width: columnWidths.currentValue }]}>
          Current Result
        </Text>
        <Text style={[styles.tableHeaderCell, { width: columnWidths.unit }]}>
          Unit
        </Text>

        {/* Previous Results Headers - RESTORED */}
        {previousResults && previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((pr, i) => (
          <View
            key={i}
            style={[styles.tableHeaderCell, { width: columnWidths.previousValue }]}
          >
            <View style={styles.previousTestDateHeader}>
              <Text style={styles.previousDateText}>
                {pr.createdAt ? formatDate(pr.createdAt) : "Previous"}
              </Text>
              <Text style={styles.previousTimeText}>
                {pr.createdAt ? formatDateTime(pr.createdAt).split(",")[1]?.trim() || "" : "Result"}
              </Text>
            </View>
          </View>
        ))}

        <Text style={[styles.tableHeaderCell, { width: columnWidths.normalRange }]}>
          Normal Range
        </Text>
      </View>

      {/* Table Body */}
      {result.parameters.map((param: any, idx: number) => {
        const { arrow, isOutOfRange, showArrow } = getResultIndicator(param.value, param.normalRange);
        const hasGenderRanges = /male.*female|female.*male/i.test(param.normalRange);
        const isLastRow = idx === result.parameters.length - 1;

        return (
          <View
            style={[
              styles.tableRow,
              isLastRow && styles.tableRowLast
            ]}
            key={idx}
          >
            {/* Parameter Name */}
            <View style={[styles.parameterCell, { width: columnWidths.parameter }]}>
              <Text style={{ fontSize: 9, textAlign: 'left' }}>
                {param.name}
              </Text>
            </View>

            {/* Current Value - HIGHLIGHTED */}
            <View style={[styles.currentValueCell, { width: columnWidths.currentValue }]}>
              <Text
                style={[
                  styles.valueText,
                  isOutOfRange
                    ? {
                      fontFamily: "DejaVu",
                      color: "#000000ff", // ✅ Red color for out-of-range
                      fontWeight: "bold"
                    }
                    : {
                      fontFamily: "LiberationSans",
                      color: "#000000ff",
                      fontWeight: "bold"
                    },
                ]}
              >
                {param.value}
                {showArrow ? ` ${arrow}` : ""}
              </Text>
            </View>

            {/* Unit */}
            <View style={[styles.unitCell, { width: columnWidths.unit }]}>
              <Text style={styles.unitText}>
                {param.unit || "-"}
              </Text>
            </View>

            {/* Previous Results - RESTORED */}
            {previousResults && previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((prev, pi) => {
              const foundPrev = (prev.parameters || []).find(
                (pp: any) => pp.name === param.name
              );
              const prevIsNumeric = foundPrev && !isNaN(Number(foundPrev.value));
              const prevResult = prevIsNumeric
                ? getResultIndicator(foundPrev.value, foundPrev.normalRange)
                : null;

              return (
                <View key={pi} style={[styles.previousValueCell, { width: columnWidths.previousValue }]}>
                  <Text
                    style={[
                      styles.previousValueText,
                      prevIsNumeric && prevResult
                        ? {
                          fontFamily: prevResult.isOutOfRange ? "DejaVu" : "LiberationSans",
                          color: prevResult.isOutOfRange ? "#000000ff" : "#666",
                        }
                        : { fontFamily: "LiberationSans", color: "#666" },
                    ]}
                  >
                    {foundPrev
                      ? prevIsNumeric
                        ? `${prevResult?.arrow || ""} ${foundPrev.value}`
                        : `${foundPrev.value}`
                      : "-"}
                  </Text>
                </View>
              );
            })}

            {/* Normal Range */}
            <View style={[styles.normalRangeCell, { width: columnWidths.normalRange }]}>
              {(hasGenderRanges ? formatGenderRanges(param.normalRange) : formatNormalRange(param.normalRange))
                .split(/[,;]/)
                .map((line, index) => (
                  <Text key={index} style={styles.normalRangeText}>
                    {line}
                  </Text>
                ))
              }
            </View>
          </View>
        );
      })}
    </View>
  );
};



// Rest of the components (Header, Footer, etc.) remain EXACTLY THE SAME as your original code...
// const Header = ({ branding }: { branding: any }) => {
//   // ✅ Yeh sab component ke START mein hona chahiye
//   const showBoth = branding?.showEnglishName && branding?.enableUrduSupport && branding?.showUrduName && branding?.nameUrdu;
//   const showUrduOnly = !branding?.showEnglishName && branding?.enableUrduSupport && branding?.showUrduName && branding?.nameUrdu;
//   // ✅ DYNAMIC FONT SIZE FUNCTION ADD KARENGE
//   const getDynamicFontSize = (text: string, isUrdu: boolean = false): number => {
//     const length = text?.length || 0;
//     const baseSize = isUrdu ? 20 : 20;

//     if (length > 25) return baseSize - 4;
//     if (length > 20) return baseSize - 2;
//     if (length < 10) return baseSize + 4;
//     return baseSize;
//   };
//   const englishFontSize = getDynamicFontSize(branding?.name, false);
//   const urduFontSize = getDynamicFontSize(branding?.nameUrdu, true);

//   return (
//     <View style={styles.header} fixed>
//       {branding.logoUrl && <Image src={branding.logoUrl} style={styles.logo} />}

//       <View style={styles.headerTextCol}>
//         {/* --------------English + Urdu Name----------- */}
//         {branding.name && (
//           <View style={styles.labNameContainer}>
//             {showBoth ? (
//               // ✅ DONO NAMES KE LIYE IMPROVED LAYOUT
//               <>
//                 <Text style={[
//                   styles.labNameEnglish,
//                   { fontSize: englishFontSize, flex: branding?.name?.length > 25 ? 2 : 1 }
//                 ]}>
//                   {branding.name}
//                 </Text>
//                 <Text style={[
//                   styles.labNameUrdu,
//                   { fontSize: urduFontSize, flex: branding?.nameUrdu?.length > 15 ? 2 : 1 }
//                 ]}>
//                   {branding.nameUrdu}
//                 </Text>
//                 <View style={{
//                   position: 'absolute',
//                   bottom: 1,
//                   left: 0,
//                   right: 0,
//                   height: 2,
//                   backgroundColor: '#1e295b',
//                   borderRadius: 1,
//                 }} />
//               </>
//             ) : showUrduOnly ? (
//               // ✅ SIRF URDU KE LIYE
//               <Text style={[styles.labNameUrdu, {
//                 fontSize: urduFontSize,
//                 textAlign: 'left',
//                 flex: 1
//               }]}>
//                 {branding.nameUrdu}
//               </Text>
//             ) : (
//               // ✅ SIRF ENGLISH KE LIYE
//               <Text
//                 style={[
//                   styles.labNameEnglish,
//                   {
//                     fontSize: englishFontSize,
//                     textAlign: 'left',
//                     flex: 1,
//                   },
//                 ]}
//                 wrap={false}   // ✅ This must be a separate prop, NOT inside style
//               >
//                 {branding.name}
//               </Text>

//             )}
//           </View>
//         )}

//         {branding.tagline && <Text style={styles.tagline}>{branding.tagline}</Text>}
//         {branding.address && <Text style={styles.address}>{branding.address}-{branding.city}</Text>}
//         {branding.contact && (
//           <Text style={styles.contact}>Contact: {branding.contact}</Text>
//         )}
//       </View>

//       <View style={{ flex: 2, flexDirection: 'column', alignItems: 'flex-end' }}>
//         {branding.showClinicRegOnReport && branding.clinicRegNumber && (
//           <View style={styles.clinicReg}>
//             <Text style={styles.clinicRegText} wrap={false}>
//               Registration #: {branding.clinicRegNumber}
//             </Text>
//           </View>
//         )}
//       </View>
//     </View >
//   );
// };


// const Footer = ({ branding }: { branding: any }) => (
//   <View style={styles.footer} fixed>
//     <Text>{branding.footerNote}</Text>
//     {!!branding.poweredBy && (
//       <Text style={{ fontSize: 9, marginTop: 4 }}>
//         Powered by: {branding.poweredBy}
//       </Text>
//     )}

//     {branding.showLegalDisclaimer && branding.legalDisclaimer && (
//       <View style={styles.legalDisclaimerBar}>
//         <Text style={styles.legalDisclaimerText}>
//           {branding.legalDisclaimer}
//         </Text>
//       </View>
//     )}

//   </View >
// );

const PageNumber = () => (
  <Text
    style={styles.pageNumber}
    render={({ pageNumber, totalPages }) =>
      `Page ${pageNumber} of ${totalPages}`
    }
    fixed
  />
);

const WatermarkLogo = () => (
  <Image src={NurrixLogoBase64} style={styles.watermarkLogo} fixed />
);

const DoctorsRow = ({ doctors }: { doctors: Array<{ name: string; qualification?: string[]; pmdcNumber?: string }> }) => (
  <>
    {doctors.map((doc, idx) => (
      <View
        key={`${doc.name}-${idx}`}
        style={{
          minWidth: 120,
          alignItems: "center",
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "bold", textAlign: "center" }}>
          {doc.name}
        </Text>
        {doc.qualification?.length > 0 && (
          <Text style={{ fontSize: 11, textAlign: "center", marginTop: 2 }}>
            {doc.qualification.join(", ")}
          </Text>
        )}
        {doc.pmdcNumber && (
          <Text style={{ fontSize: 10, textAlign: "center", color: "#000000ff", marginTop: 1 }}>
            PMDC: {doc.pmdcNumber}
          </Text>
        )}
      </View>
    ))}
  </>
);

interface TestResultPDFProps {
  result: any;
  previousResults?: any[];
  branding?: {
    name?: string;
    tagline?: string;
    logoUrl?: string;
    email?: string;
    address?: string;
    city?: string;
    contact?: string;
    footerNote?: string;
    poweredBy?: string;
    clinicRegNumber?: string;
    showClinicRegOnReport?: boolean;
    legalDisclaimer?: string;
    showLegalDisclaimer?: boolean;
    showUnverifiedWatermark?: boolean;
    enableUrduSupport?: boolean;
    nameUrdu?: boolean,
    showUrduName?: boolean,
    showEnglishName?: boolean,
    lablogoWatermark?: boolean,
    letterheadFormat?: string,
    themeColor?: string;
    accentColor?: string;
    useWelfareFormat?: boolean;
    projectText?: string;
    ngoName?: string;
  } | null;
  qrImage?: string;
  plainMode?: boolean;
  doctors?: Array<{ name: string; qualification?: string[]; pmdcNumber?: string }>;
  showComparison?: boolean;
}

export const TestResultPDF = ({
  result,
  previousResults = [],
  branding,
  plainMode = false,
  doctors = [],
  qrImage,
  showComparison = true,
}: TestResultPDFProps) => {
  const patient = result?.patientTest?.patient || {};
  const test = result?.patientTest?.test || {};
  const { formatDate, formatDateTime, sampleCollectionEnabled } = useLabFormat();
  const { doctors: signatoryDoctors } = useSignatoryDoctors();

  const finalDoctors = (doctors && doctors.length > 0
    ? doctors
    : (signatoryDoctors || [])
  ).filter(doc => !!doc.showOnReport);


  const safeBranding = {
    // ✅ COMMON FIELDS (Both formats)
    name: branding?.name || "-",
    labName: branding?.name || "-",
    tagline: branding?.tagline || "",
    logoUrl: branding?.logoUrl || "",
    address: branding?.address || "",
    city: branding?.city || "",
    contact: branding?.contact || "",
    email: branding?.email || "",
    footerNote: branding?.footerNote || "",
    clinicRegNumber: branding?.clinicRegNumber || "",

    // ✅ LABFLOW SPECIFIC
    showClinicRegOnReport: branding?.showClinicRegOnReport ?? false,
    nameUrdu: branding?.nameUrdu || "",
    showUrduName: branding?.showUrduName ?? false,
    showEnglishName: branding?.showEnglishName ?? true,
    enableUrduSupport: branding?.enableUrduSupport ?? false,

    // ✅ WELFARE SPECIFIC  
    showClinicReg: branding?.showClinicRegOnReport ?? false,
    watermarkUrl: branding?.logoUrl || "",
    lablogoWatermarkUrl: branding?.logoUrl || "",

    // ✅ WELFARE PROJECT FIELDS
    useWelfareFormat: branding?.useWelfareFormat ?? false,
    projectText: branding?.projectText || "a project of",
    ngoName: branding?.ngoName || "",

    // ✅ COMMON BRANDING
    legalDisclaimer: branding?.legalDisclaimer || "",
    showLegalDisclaimer: branding?.showLegalDisclaimer ?? false,
    showUnverifiedWatermark: branding?.showUnverifiedWatermark ?? false,
    lablogoWatermark: branding?.lablogoWatermark ?? true,
    letterheadFormat: branding?.letterheadFormat || 'labflow',
    themeColor: branding?.themeColor || "#1e295b",
    accentColor: branding?.accentColor || "#0f766e",
  };

  const dob = patient?.dateOfBirth
    ? patient.dateOfBirth
    : patient?.dobPrecision === "year" && patient?.birthYear
      ? new Date(`${patient.birthYear}-01-01T00:00:00.000Z`).toISOString()
      : "";

  const mainRemark = result?.doctorRemarks || result?.findings || result?.remarks || "";
  const remarksLabel = !!result?.doctorRemarks
    ? "Doctor's Remarks"
    : !!result?.findings
      ? "Findings"
      : !!result?.remarks
        ? "Remarks"
        : "";

  const reporter = result?.reportedBy?.role?.name === "doctor" && result?.reportedBy?.name
    ? `Dr. ${result?.reportedBy?.name}`
    : result?.reportedBy?.name || result?.reportedBy?.email || "Lab Tech";

  const status = result?.patientTest?.status || result?.status || "-";
  const showWatermark = branding?.showUnverifiedWatermark;

  const renderContent = () => (
    <>
      {/* Patient Info - COMPLETE AND RESTORED */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Patient Information</Text>

        <View style={styles.patientHeaderRow}>
          {/* -------- Left: Patient Info Grid (2 columns) -------- */}
          <View style={styles.patientGrid}>

            {/* ✅ Row 1: Patient ID + Name */}
            <View style={styles.patientRow}>
              <View style={styles.patientItem}>
                <Text style={styles.label}>Patient ID:</Text>
                <Text style={styles.value}>{patient?.patientId || "-"}</Text>
              </View>

              <View style={styles.patientItem}>
                <Text style={styles.label}>Name:</Text>
                <Text style={styles.value}>{patient?.fullName || "-"}</Text>
              </View>
            </View>

            {/* ✅ Row 2: Age + Gender */}
            <View style={styles.patientRow}>
              <View style={styles.patientItem}>
                <Text style={styles.label}>Age:</Text>
                <Text style={styles.value}>{calculateAge(dob) || "-"}</Text>
              </View>

              <View style={styles.patientItem}>
                <Text style={styles.label}>Gender:</Text>
                <Text style={styles.value}>
                  {patient?.gender
                    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
                    : "-"}
                </Text>
              </View>
            </View>

            {/* ✅ Row 3: Referred By + Visit Date */}
            <View style={styles.patientRow}>
              <View style={styles.patientItem}>
                <Text style={styles.label}>Referred By:</Text>
                <Text style={styles.value}>
                  {result?.patientTest?.referredByName || "-"}
                </Text>
              </View>

              <View style={styles.patientItem}>
                <Text style={styles.label}>Visit Date:</Text>
                <Text style={styles.value}>
                  {result?.patientTest?.visitDate
                    ? formatDate(result.patientTest.visitDate)
                    : result?.createdAt
                      ? formatDate(result.createdAt)
                      : "-"}
                </Text>
              </View>
            </View>

            {/* ✅ Row 4: Collected At + Sample Time */}
            <View style={styles.patientRow}>
              <View style={styles.patientItem}>
                <Text style={styles.label}>Collected At:</Text>
                <Text style={styles.value}>
                  {result?.collectionSpot || result?.sampleCollectionLocation || "Lab"}
                </Text>
              </View>

              <View style={styles.patientItem}>
                {sampleCollectionEnabled && (
                  <>
                    <Text style={styles.label}>Sample Time:</Text>
                    <Text style={styles.value}>
                      {result?.sampleCollection?.collectionDate
                        || result?.sampleCollection?.collectionTime
                        || result?.sampleCollection?.createdAt
                        ? [

                          formatDateTime(result?.sampleCollection?.createdAt || ""),
                        ]
                          .filter(Boolean)
                          .join(", ")
                        : "-"}
                    </Text>
                  </>
                )}
              </View>
            </View>

            {/* ✅ Row 5: Reporting Time (Full width) */}
            <View style={styles.patientRow}>
              <View style={[styles.patientItem, { flex: 2 }]}>
                <Text style={styles.label}>Reporting Time:</Text>
                <Text style={styles.value}>
                  {result?.reportedAt
                    ? formatDateTime(result.reportedAt)
                    : result?.updatedAt
                      ? formatDateTime(result.updatedAt)
                      : result?.createdAt
                        ? formatDateTime(result.createdAt)
                        : "-"}
                </Text>
              </View>
            </View>

          </View>

          {/* -------- Right: QR Code -------- */}
          <View style={styles.qrCodeWrapper}>
            {qrImage ? (
              <>
                <Image src={qrImage} style={styles.qrCode} />
                <Text style={styles.qrCodeLabel}>Scan to Verify</Text>
              </>
            ) : (
              <Text style={styles.qrCodeLabel}>QR Code</Text>
            )}
          </View>
        </View>
      </View>



      {/* Test Info */}
      < View style={styles.section} >
        <Text style={styles.sectionTitle}>Test Information</Text>
        <View style={styles.testInfoRow}>
          <View style={styles.patientItem}>
            <Text>
              <Text style={styles.label}>Test Name:</Text>
              <Text style={styles.value}>{test?.testName || "-"}</Text>
            </Text>
          </View>
          <View style={styles.patientItem}>
            <Text>
              <Text style={styles.label}>Test Type:</Text>
              <Text style={styles.value}>
                {test?.domain || test?.testType || "-"}
              </Text>
            </Text>
          </View>
          <View style={styles.patientItem}>
            <Text>
              <Text style={styles.label}>Test Type:</Text>
              <Text style={styles.value}>
                {test?.domain || test?.testCategory || "-"}
              </Text>
            </Text>
          </View>
        </View>
      </View >

      {/* ✅ ENHANCED PARAMETER TABLE WITH ALL FEATURES */}
      {
        Array.isArray(result?.parameters) && result.parameters.length > 0 && (
          <EnhancedParameterTable
            result={result}
            previousResults={previousResults}
          />
        )
      }

      {/* Doctor Remarks / Findings / Remarks */}
      {
        mainRemark && (
          <View style={styles.remarksBlock}>
            <Text style={styles.remarksTitle}>{remarksLabel}</Text>
            {htmlToPdfElements(mainRemark)}
          </View>
        )
      }

      {/* Watermark if unverified */}
      {
        status === "completed" &&
        showWatermark &&
        ![result?.doctorRemarks, result?.findings, result?.remarks]
          .some(x => typeof x === "string" && x.trim().length > 0) && (
          <Text style={styles.watermark} fixed>
            UNVERIFIED
          </Text>
        )
      }

      {/* Reported By */}
      <View style={{ marginTop: 12 }}>
        <Text>
          <Text style={styles.label}>Reported By:</Text>{" "}
          <Text style={styles.value}>{reporter}</Text>
        </Text>
      </View>
    </>
  );

  const getPageStyle = (plainMode: boolean) => ({
    ...styles.page,
    paddingTop: plainMode ? 80 : 10,
  });

  // ✅ Get current format components
  const getFormatComponents = (format: string) => {
    return formatRegistry[format as keyof typeof formatRegistry] || formatRegistry.labflow;
  };

  const Reportformat = safeBranding.letterheadFormat || 'labflow';
  const { Header, Footer } = getFormatComponents(Reportformat);

  return (
    <Document>
      <Page style={getPageStyle(plainMode)} wrap>
        {!plainMode && <Header data={safeBranding} theme={safeBranding.themeColor} />}
        {renderContent()}

        {finalDoctors.length > 0 && (
          <View style={styles.doctorsRow}>
            <DoctorsRow doctors={finalDoctors} />
          </View>
        )}

        {safeBranding?.lablogoWatermark && safeBranding?.logoUrl && (
          <Image src={safeBranding.logoUrl} style={styles.watermarkCenterLogo} fixed />
        )}


        <WatermarkLogo />
        {!plainMode && <Footer data={safeBranding} theme={safeBranding.themeColor} />}
        {plainMode && <View style={{ height: FOOTER_HEIGHT }} />}

        {/* <PageNumber /> */}
      </Page>
    </Document>
  );
};