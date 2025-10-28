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
    paddingBottom: FOOTER_HEIGHT,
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
    width: 65,
    height: 65,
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
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e295b",
    flex: 1,
    textAlign: 'left',
    paddingRight: 10,
  },
  labNameUrdu: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1e295b",
    fontFamily: "JameelNoori",
    flex: 1,
    textAlign: 'right',
    direction: 'rtl',
    paddingLeft: 10,
  },
  tagline: {
    fontSize: 14,
    fontStyle: "italic",
    color: "#497ca9",
    marginBottom: 3,
    width: "100%",
  },
  address: {
    fontSize: 10,
    color: "#000000ff",
    marginBottom: 1,
    width: "100%",
  },
  contact: {
    fontSize: 10,
    color: "#777",
    marginBottom: 1,
    width: "100%",
  },
  clinicReg: {
    fontSize: 10,
    color: "#0f766e",
    fontWeight: "bold",
    textDecoration: "underline",
    textAlign: "right",
    marginBottom: 8,
  },
  legalDisclaimerBar: {
    backgroundColor: "#010101ff",
    borderRadius: 2,
    paddingVertical: 1,
    paddingHorizontal: 4,
    maxWidth: 120,
  },
  legalDisclaimerText: {
    fontSize: 6,
    color: "#fcfcfcff",
    fontWeight: "bold",
    textTransform: "uppercase",
    textAlign: "center",
  },
  section: {
    marginBottom: 6,
    padding: 8,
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
    flexDirection: "column",
    gap: 0,
  },
  patientRow: {
    flexDirection: "row",
    marginBottom: 2,
    alignItems: "center",
  },
  patientColumn: {
    flex: 1,
    paddingRight: 15,
  },
  patientItem: {
    marginBottom: 1,
    flexDirection: "row",
    alignItems: "baseline",
  },
  label: {
    fontWeight: "bold",
    color: "#374151",
    fontSize: 9,
    marginRight: 2,
  },
  value: {
    fontSize: 9,
    color: "#1a222e",
    marginLeft: 2,
  },
  testInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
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
    color: "#374151",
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
    bottom: FOOTER_HEIGHT + 0,
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 30,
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
              <Text style={styles.normalRangeText}>
                {hasGenderRanges ? formatGenderRanges(param.normalRange) : formatNormalRange(param.normalRange)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

// Rest of the components (Header, Footer, etc.) remain EXACTLY THE SAME as your original code...
const Header = ({ branding }: { branding: any }) => (
  <View style={styles.header} fixed>
    {branding.logoUrl && <Image src={branding.logoUrl} style={styles.logo} />}

    <View style={styles.headerTextCol}>
      {/* --------------English + Urdu Name----------- */}
      {branding.name && (
        <View style={styles.labNameContainer}>
          {(() => {
            const showBoth = branding.showEnglishName && branding.enableUrduSupport && branding.showUrduName && branding.nameUrdu;
            const showUrduOnly = !branding.showEnglishName && branding.enableUrduSupport && branding.showUrduName && branding.nameUrdu;
            const showEnglishOnly = branding.showEnglishName && (!branding.enableUrduSupport || !branding.showUrduName || !branding.nameUrdu);

            if (showBoth) {
              return (
                <>
                  <Text style={styles.labNameEnglish}>{branding.name}</Text>
                  <Text style={styles.labNameUrdu}>{branding.nameUrdu}</Text>
                </>
              );
            }

            if (showUrduOnly) {
              return (
                <Text style={[styles.labNameUrdu, { flex: 1, textAlign: 'center' }]}>
                  {branding.nameUrdu}
                </Text>
              );
            }

            // Default: English Only
            return (
              <Text style={[styles.labNameEnglish, { flex: 1, textAlign: 'center' }]}>
                {branding.name}
              </Text>
            );
          })()}
        </View>
      )}


      {branding.tagline && <Text style={styles.tagline}>{branding.tagline}</Text>}
      {branding.address && <Text style={styles.address}>{branding.address}-{branding.city}</Text>}
      {branding.contact && (
        <Text style={styles.contact}>Contact: {branding.contact}</Text>
      )}
    </View>

    <View style={{ flex: 2, flexDirection: 'column', alignItems: 'flex-end' }}>
      {branding.showClinicRegOnReport && branding.clinicRegNumber && (
        <Text style={styles.clinicReg} wrap={false}>
          Registration #: {branding.clinicRegNumber}
        </Text>
      )}

      {branding.showLegalDisclaimer && branding.legalDisclaimer && (
        <View style={styles.legalDisclaimerBar}>
          <Text style={styles.legalDisclaimerText}>
            {branding.legalDisclaimer}
          </Text>
        </View>
      )}
    </View>
  </View>
);

const Footer = ({ branding }: { branding: any }) => (
  <View style={styles.footer} fixed>
    <Text>{branding.footerNote}</Text>
    {!!branding.poweredBy && (
      <Text style={{ fontSize: 9, marginTop: 4 }}>
        Powered by: {branding.poweredBy}
      </Text>
    )}
  </View>
);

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
          <Text style={{ fontSize: 10, textAlign: "center", color: "#204080", marginTop: 1 }}>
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
  } | null;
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
  showComparison = true,
}: TestResultPDFProps) => {
  const patient = result?.patientTest?.patient || {};
  const test = result?.patientTest?.test || {};
  const { formatDate, formatDateTime, sampleCollectionEnabled } = useLabFormat();
  const { doctors: signatoryDoctors } = useSignatoryDoctors();
  console.log("🔍 FULL BRANDING DATA:", branding);
  console.log("🕌 URDU SPECIFIC FIELDS:", {
    enableUrduSupport: branding?.enableUrduSupport,
    showUrduName: branding?.showUrduName,
    nameUrdu: branding?.nameUrdu,

  });
  const finalDoctors = (doctors && doctors.length > 0
    ? doctors
    : (signatoryDoctors || [])
  ).filter(doc => !!doc.showOnReport);

  const safeBranding = {
    name: branding?.name || "-",
    tagline: branding?.tagline || "",
    logoUrl: branding?.logoUrl || "",
    address: branding?.address || "",
    city: branding?.city || "",
    contact: branding?.contact || "",
    footerNote: branding?.footerNote || "",
    clinicRegNumber: branding?.clinicRegNumber || "",
    showClinicRegOnReport: branding?.showClinicRegOnReport ?? false,
    legalDisclaimer: branding?.legalDisclaimer || "",
    showLegalDisclaimer: branding?.showLegalDisclaimer ?? false,
    showUnverifiedWatermark: branding?.showUnverifiedWatermark ?? false,
    enableUrduSupport: branding?.enableUrduSupport ?? false,
    nameUrdu: branding?.nameUrdu || "",
    showUrduName: branding?.showUrduName ?? false,
    showEnglishName: branding?.showEnglishName ?? true,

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
        <View style={styles.patientGrid}>
          <View style={styles.patientRow}>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Patient ID:</Text>
                <Text style={styles.value}>{patient?.patientId || "-"}</Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Name:</Text>
                <Text style={styles.value}>{patient?.fullName || "-"}</Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                {sampleCollectionEnabled && (
                  <>
                    <Text style={styles.label}>Sample Time: </Text>
                    <Text style={styles.value}>
                      {result?.sampleCollection?.collectionDate ||
                        result?.sampleCollection?.collectionTime ||
                        result?.sampleCollection?.createdAt
                        ? formatDateTime(
                          result.sampleCollection.collectionDate ||
                          result.sampleCollection.collectionTime ||
                          result.sampleCollection.createdAt
                        )
                        : "-"}
                    </Text>
                  </>
                )}
              </Text>
            </View>
          </View>
          <View style={styles.patientRow}>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Age:</Text>
                <Text style={styles.value}>{calculateAge(dob) || "-"}</Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Gender:</Text>
                <Text style={styles.value}>
                  {patient?.gender
                    ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1)
                    : "-"}
                </Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Collected At:</Text>
                <Text style={styles.value}>
                  {result?.collectionSpot || result?.sampleCollectionLocation || "Lab"}
                </Text>
              </Text>
            </View>
          </View>
          <View style={styles.patientRow}>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Referred By:</Text>
                <Text style={styles.value}>
                  {result?.patientTest?.referredByName || "-"}
                </Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Visit Date:</Text>
                <Text style={styles.value}>
                  {result?.patientTest?.visitDate
                    ? formatDate(result.patientTest.visitDate)
                    : result?.createdAt
                      ? formatDate(result.createdAt)
                      : "-"}
                </Text>
              </Text>
            </View>
            <View style={styles.patientColumn}>
              <Text style={styles.patientItem}>
                <Text style={styles.label}>Reporting Time:</Text>
                <Text style={[styles.value, { fontSize: 8 }]}>
                  {result?.reportedAt
                    ? formatDateTime(result.reportedAt)
                    : result?.updatedAt
                      ? formatDateTime(result.updatedAt)
                      : result?.createdAt
                        ? formatDateTime(result.createdAt)
                        : "-"}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Test Info */}
      <View style={styles.section}>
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
      </View>

      {/* ✅ ENHANCED PARAMETER TABLE WITH ALL FEATURES */}
      {Array.isArray(result?.parameters) && result.parameters.length > 0 && (
        <EnhancedParameterTable
          result={result}
          previousResults={previousResults}
        />
      )}

      {/* Doctor Remarks / Findings / Remarks */}
      {mainRemark && (
        <View style={styles.remarksBlock}>
          <Text style={styles.remarksTitle}>{remarksLabel}</Text>
          {htmlToPdfElements(mainRemark)}
        </View>
      )}

      {/* Watermark if unverified */}
      {status === "completed" &&
        showWatermark &&
        ![result?.doctorRemarks, result?.findings, result?.remarks]
          .some(x => typeof x === "string" && x.trim().length > 0) && (
          <Text style={styles.watermark} fixed>
            UNVERIFIED
          </Text>
        )}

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

  return (
    <Document>
      <Page style={getPageStyle(plainMode)} wrap>
        {!plainMode && <Header branding={safeBranding} />}
        {renderContent()}
        {!plainMode && <Footer branding={safeBranding} />}
        {plainMode && <View style={{ height: FOOTER_HEIGHT }} />}
        {finalDoctors.length > 0 && (
          <View style={styles.doctorsRow}>
            <DoctorsRow doctors={finalDoctors} />
          </View>
        )}
        <WatermarkLogo />
        <PageNumber />
      </Page>
    </Document>
  );
};