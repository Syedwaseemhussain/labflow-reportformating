// src/components/test-results/TestResultPDF.tsx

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

// Font registrations
Font.register({ family: "DejaVu", src: DejaVuSans });
Font.register({
  family: "Helvetica-Bold",
  fonts: [{ src: "https://fonts.gstatic.com/s/helvetica/v6/84f122f2b289c124.ttf" }],
});

const HEADER_SPACE = 150;
const FOOTER_HEIGHT = 50;

const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontSize: 11,
    paddingTop: HEADER_SPACE,
    paddingBottom: FOOTER_HEIGHT,
    fontFamily: "Helvetica",
    position: "relative",
    backgroundColor: "#fff",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "flex-start",
    textAlign: "left",
    marginBottom: 15,
    borderBottom: "1 solid #eee",
    paddingBottom: 8,
    paddingTop: 10,
    width: "100%",
  },
  logo: {
    width: 54,
    height: 54,
    marginRight: 18,
    alignSelf: "flex-start",
  },
  headerTextCol: {
    flex: 4,
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "flex-start",
    maxWidth: "100%",
  },
  headerRightCol: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    gap: 4,
    minWidth: 190,
  },
  labName: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
    color: "#1e295b",
    letterSpacing: 0.8,
    width: "100%",
  },
  tagline: {
    fontSize: 12,
    fontStyle: "italic",
    color: "#497ca9",
    marginBottom: 3,
    width: "100%",
  },
  address: {
    fontSize: 10,
    color: "#777",
    marginBottom: 2,
    width: "100%",
  },
  contact: {
    fontSize: 10,
    color: "#777",
    marginBottom: 2,
    width: "100%",
  },
  clinicReg: {
    fontSize: 10,
    color: "#0f766e",
    fontWeight: "bold",
    textDecoration: "underline",
    textAlign: "right",
    marginBottom: 15,
  },
  legalDisclaimerBar: {
    backgroundColor: "#010101ff",
    borderRadius: 2,
    paddingVertical: 2,
    paddingHorizontal: 6,
    maxWidth: 150,
    textAlign: "right",
    alignSelf: "flex-end",
    marginTop: 15,
  },
  legalDisclaimerText: {
    fontSize: 7,
    color: "#fcfcfcff",
    fontWeight: "bold",
    textTransform: "uppercase",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  section: {
    marginBottom: 10,
    padding: 16,
    border: "1 solid #e3e8ef",
    borderRadius: 10,
    backgroundColor: "#f9fbfd",
    boxShadow: "0 1px 4px rgba(44,62,80,0.04)",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 4,
    color: "#223366",
    letterSpacing: 1,
    borderBottom: "1 solid #e2e2e2",
    paddingBottom: 3,
  },
  patientGrid: {
    display: "flex",
    flexDirection: "column",
    gap: 0,
  },
  patientRow: {
    flexDirection: "row",
    marginBottom: 5,
    alignItems: "center",
    paddingVertical: 1,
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
    fontSize: 11,
    marginRight: 2,
  },
  value: {
    fontSize: 11,
    color: "#1a222e",
    marginLeft: 3,
    fontWeight: 400,
  },
  testInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 50,
  },
  table: {
    marginTop: 2,
    border: "1 solid #ccc",
    borderRadius: 4,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #e0e0e0",
    padding: 5,
    alignItems: "center",
  },
  tableHeader: {
    fontWeight: "bold",
    backgroundColor: "#f5f7fb",
    color: "#223366",
    borderBottom: "2 solid #e0e6ed",
  },
  cell: {
    width: "25%",
    fontSize: 11,
    paddingRight: 3,
  },
  comparisonContainer: {
    marginTop: 15,
    border: "1 solid #e2e8f0",
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#fafafa',
  },
  comparisonTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#334155",
    textAlign: 'center',
  },
  remarksBlock: {
    marginTop: 12,
    fontSize: 11,
    lineHeight: 1.7,
    backgroundColor: "#f5f7fb",
    border: "1 solid #e2e2e2",
    borderRadius: 4,
    padding: 10,
  },
  remarksTitle: {
    fontWeight: "bold",
    fontSize: 12,
    color: "#41558B",
    marginBottom: 6,
    textDecoration: "underline",
  },
  doctorsRow: {
    position: "absolute",
    left: 30,
    right: 30,
    bottom: FOOTER_HEIGHT + 0,
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 44,
  },
  cellSmall: {
    fontSize: 8,
    color: "#7e7e7e",
    textAlign: "center",
    marginTop: 2,
    marginBottom: -1,
  },
  footer: {
    position: "absolute",
    left: 30,
    right: 30,
    bottom: 0,
    height: FOOTER_HEIGHT,
    textAlign: "center",
    fontSize: 10,
    color: "#666",
    borderTop: "1 solid #eee",
    paddingTop: 8,
    backgroundColor: "#fff",
    zIndex: 2,
  },
  pageNumber: {
    position: "absolute",
    fontSize: 10,
    bottom: 12,
    right: 30,
    color: "#AAA",
  },
  watermark: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%) rotate(-30deg)",
    fontSize: 44,
    opacity: 0.10,
    fontWeight: "extrabold",
    color: "#222",
    textTransform: "uppercase",
  },
  watermarkLogo: {
    position: "absolute",
    right: 32,
    bottom: 45,
    width: 50,
    opacity: 0.85,
  },
  previousTestHeader: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#41558B",
    backgroundColor: "#f0f5ff",
    padding: 5,
    borderRadius: 3,
  },
  previousTestContainer: {
    marginBottom: 15,
    border: "1 solid #ddd",
    borderRadius: 5,
    padding: 10,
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

  const renderContent = () => (
    <>
      {/* Patient Info (same as your code) */}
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
                <Text style={styles.value}>
                  {result?.sampleCollectionDate && result?.sampleCollectionTime
                    ? `${formatDate(result.sampleCollectionDate)}, ${result.sampleCollectionTime}`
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
                <Text style={styles.value}>
                  {result?.reportedAt
                    ? formatDate(result.reportedAt)
                    : result?.updatedAt
                      ? formatDate(result.updatedAt)
                      : "-"}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Test Info (same as your code) */}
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

      {/* --- Parameter Table --- */}

     // --- Parameter Table ---
      {Array.isArray(result?.parameters) && result.parameters.length > 0 && (
        <View style={styles.table}>
          {/* Table Header */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={{ ...styles.cell, width: "30%" }}>Parameter</Text>
            <Text style={{ ...styles.cell, width: "20%" }}>Current</Text>

            {/* Only show previous results columns if they exist */}
            {previousResults && previousResults.length > 0 && previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((pr, i) => (
              <View
                key={i}
                style={{
                  ...styles.cell,
                  width: "15%",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 9, textAlign: 'center' }}>
                  {pr.createdAt ? formatDate(pr.createdAt) : "-"}
                </Text>
                <Text style={{ fontSize: 7, textAlign: 'center', color: '#666', marginTop: 2 }}>
                  {pr.createdAt ? formatDateTime(pr.createdAt).split(",")[1]?.trim() || "" : ""}
                </Text>
              </View>
            ))}

            <Text style={{
              ...styles.cell,
              width: previousResults && previousResults.length > 0 ? "20%" : "50%",
              textAlign: 'center'
            }}>
              Normal Range
            </Text>
          </View>

          {/* Table Body */}
          {result.parameters.map((param: any, idx: number) => {
            const currentResult = getResultIndicator(param.value, param.normalRange);

            return (
              <View style={styles.tableRow} key={idx}>
                {/* Parameter Name */}
                <Text style={{ ...styles.cell, width: "30%", fontWeight: 'bold' }}>
                  {param.name}
                </Text>

                {/* Current Value with Arrow */}
                <Text
                  style={{
                    ...styles.cell,
                    width: "20%",
                    textAlign: 'center',
                    fontFamily: currentResult.isOutOfRange ? "DejaVu" : "Helvetica",
                    fontWeight: currentResult.isOutOfRange ? "bold" : "normal",
                    color: currentResult.isOutOfRange ? "#b91c1c" : "#1a222e",
                  }}
                >
                  {currentResult.arrow ? `${currentResult.arrow} ` : ""}
                  {param.value} {param.unit}
                </Text>

                {/* Previous Results (only if they exist) */}
                {previousResults && previousResults.length > 0 && previousResults.slice(0, MAX_PREVIOUS_RESULTS).map((prev, pi) => {
                  const foundPrev = (prev.parameters || []).find((pp: any) => pp.name === param.name);
                  const prevResult = foundPrev ? getResultIndicator(foundPrev.value, foundPrev.normalRange) : null;

                  return (
                    <Text
                      key={pi}
                      style={{
                        ...styles.cell,
                        width: "15%",
                        textAlign: 'center',
                        fontFamily: prevResult?.isOutOfRange ? "DejaVu" : "Helvetica",
                        fontWeight: prevResult?.isOutOfRange ? "bold" : "normal",
                        color: prevResult?.isOutOfRange ? "#b91c1c" : "#1a222e",
                      }}
                    >
                      {foundPrev
                        ? `${prevResult?.arrow || ""} ${foundPrev.value} ${foundPrev.unit || ""}`
                        : "-"}
                    </Text>
                  );
                })}

                {/* Normal Range */}
                <Text style={{
                  ...styles.cell,
                  width: previousResults && previousResults.length > 0 ? "20%" : "50%",
                  textAlign: 'center',
                  fontSize: 9
                }}>
                  {param.normalRange}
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
      <View style={{ marginTop: 22 }}>
        <Text>
          <Text style={styles.label}>Reported By:</Text>{" "}
          <Text style={styles.value}>{reporter}</Text>
        </Text>
      </View>
    </>
  );

  const getPageStyle = (plainMode: boolean) => ({
    ...styles.page,
    paddingTop: plainMode ? HEADER_SPACE : 10,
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