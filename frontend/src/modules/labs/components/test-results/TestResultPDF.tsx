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


// ✅ Fonts register
Font.register({ family: "DejaVu", src: DejaVuSans });
Font.register({
  family: "LiberationSans",
  fonts: [
    { src: LiberationSansItalic, fontStyle: "italic" },
    { src: LiberationSansBold, fontWeight: "bold" },
  ],
});
const PAGE_MARGIN_HORIZONTAL = 30;
const HEADER_SPACE = 175;
const FOOTER_HEIGHT = 40;

const styles = StyleSheet.create({
  page: {
    padding: 10, // Reduced padding
    fontSize: 10,  // Slightly smaller base font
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
    justifyContent: "space-between", // Better spacing
    marginBottom: 10, // Reduced margin
    borderBottom: "1 solid #000000",
    paddingBottom: 5,
    paddingTop: 10,
    width: "100%",
  },
  logo: {
    width: 65, // Smaller logo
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
  labName: {
    fontSize: 25, // Smaller title
    fontWeight: "bold",
    marginBottom: 3,
    color: "#1e295b",
    letterSpacing: 0.8,
    width: "100%",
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
    color: "#777",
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
  },
  table: {
    marginTop: 4,
    border: "1 solid #000000",
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "#ffffff",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #000000",
    minHeight: 12,
    alignItems: "center",
  },
  tableRowLast: {
    borderBottom: "none",
  },
  tableHeader: {
    fontWeight: "bold",
    backgroundColor: "#f1f5f9",
    color: "#1e293b",
    borderBottom: "1 solid #000000",
    minHeight: 24,
  },
  tableHeaderCell: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#1e293b",
    textAlign: "center",
    paddingVertical: 4,
    paddingHorizontal: 3,
  },
  parameterCell: {
    width: "28%",
    fontSize: 9,
    fontWeight: "600",
    color: "#374151",
    paddingLeft: 6,
    paddingRight: 4,
    paddingVertical: 1,
    textAlign: "left",
  },
  currentValueCell: {
    width: "22%",
    paddingHorizontal: 4,
    paddingVertical: 4,
    textAlign: "center",
  },
  valueText: {
    fontSize: 10,
    fontWeight: "bold",
    textAlign: "center",
  },
  previousValueCell: {
    width: "15%",
    paddingHorizontal: 2,
    paddingVertical: 4,
    textAlign: "center",
  },
  previousValueText: {
    fontSize: 8,
    textAlign: "center",
  },
  normalRangeCell: {
    paddingHorizontal: 4,
    paddingVertical: 4,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  normalRangeText: {
    fontSize: 8,
    textAlign: "center",
    color: "#475569",
    lineHeight: 1.2,
  },
  previousTestDateHeader: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
  previousDateText: {
    fontSize: 7,
    textAlign: 'center',
    color: "#1e293b",
    fontWeight: "600",
    marginBottom: 1,
  },
  previousTimeText: {
    fontSize: 6,
    textAlign: 'center',
    color: '#64748b',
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
    color: "#41558B",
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


const Header = ({ branding }: { branding: any }) => (
  <View style={styles.header} fixed>
    {branding.logoUrl && <Image src={branding.logoUrl} style={styles.logo} />}

    <View style={styles.headerTextCol}>
      <Text style={styles.labName}>{branding.name}</Text>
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
  const { formatDate, formatDateTime } = useLabFormat();
  const { doctors: signatoryDoctors } = useSignatoryDoctors();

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
    poweredBy: branding?.poweredBy || "",
    clinicRegNumber: branding?.clinicRegNumber || "",
    showClinicRegOnReport: branding?.showClinicRegOnReport ?? false,
    legalDisclaimer: branding?.legalDisclaimer || "",
    showLegalDisclaimer: branding?.showLegalDisclaimer ?? false,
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

  const MAX_PREVIOUS_RESULTS = 3;
  console.log(result?.sampleCollection?.collectionDate);


  const renderContent = () => (
    <>
      {/* Patient Info */}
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
                <Text style={styles.label}>Sample Time:</Text>
                {/* Sample Time */}
                <Text style={styles.value}>
                  {result?.sampleCollection?.collectionDate || result?.sampleCollection?.collectionTime || result?.sampleCollection?.createdAt
                    ? [

                      formatDateTime(result?.sampleCollection?.createdAt || ""),
                    ]
                      .filter(Boolean)
                      .join(", ")
                    : "-"}
                </Text>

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
        </View>
      </View>

      {/* Enhanced Parameter Table */}
      {Array.isArray(result?.parameters) && result.parameters.length > 0 && (
        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.tableHeaderCell, styles.parameterCell]}>
              Parameter
            </Text>
            <Text style={[styles.tableHeaderCell, styles.currentValueCell]}>
              Current Result
            </Text>

            {/* Previous Results Headers */}
            {previousResults && previousResults.length > 0 && previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((pr, i) => (
              <View
                key={i}
                style={[styles.tableHeaderCell, styles.previousValueCell]}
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

            <Text style={[
              styles.tableHeaderCell,
              styles.normalRangeCell,
              { width: previousResults && previousResults.length > 0 ? "20%" : "50%" }
            ]}>
              Normal Range
            </Text>
          </View>

          {/* Table Body */}
          {result.parameters.map((param: any, idx: number) => {
            const { arrow, isOutOfRange, showArrow } = getResultIndicator(param.value, param.normalRange);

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
                <Text style={styles.parameterCell}>
                  {param.name}
                </Text>

                {/* Current Value */}
                <Text
                  style={[
                    styles.currentValueCell,
                    styles.valueText,
                    isOutOfRange
                      ? {
                        fontFamily: "DejaVu",
                        color: "#040404ff",
                      }
                      : { fontFamily: "LiberationSans", color: "#111" },
                  ]}
                >
                  {showArrow ? `${arrow} ` : ""}
                  {param.value} {param.unit || ""}
                </Text>

                {/* Previous Results */}
                {previousResults && previousResults.length > 0 &&
                  previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((prev, pi) => {
                    const foundPrev = (prev.parameters || []).find(
                      (pp: any) => pp.name === param.name
                    );
                    const prevIsNumeric = foundPrev && !isNaN(Number(foundPrev.value));
                    const prevResult = prevIsNumeric
                      ? getResultIndicator(foundPrev.value, foundPrev.normalRange)
                      : null;

                    return (
                      <Text
                        key={pi}
                        style={[
                          styles.previousValueCell,
                          styles.previousValueText,
                          prevIsNumeric && prevResult
                            ? {
                              fontFamily: prevResult.isOutOfRange
                                ? "DejaVu"
                                : "LiberationSans",
                              color: prevResult.isOutOfRange
                                ? "#050505ff"
                                : "#374151",
                            }
                            : { fontFamily: "DejaVu", color: "#333" },
                        ]}
                      >
                        {foundPrev
                          ? prevIsNumeric
                            ? `${prevResult?.arrow || ""} ${foundPrev.value} ${foundPrev.unit || ""
                            }`
                            : `${foundPrev.value} ${foundPrev.unit || ""}`
                          : "-"}
                      </Text>
                    );
                  })}

                {/* Normal Range */}
                <Text
                  style={[
                    styles.normalRangeCell,
                    styles.normalRangeText,
                    {
                      width:
                        previousResults && previousResults.length > 0
                          ? "20%"
                          : "50%",
                    },
                  ]}
                >
                  {param.normalRange || "-"}
                </Text>
              </View>
            );
          })}

        </View>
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