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
import { NurisLogoBase64 } from "@/constants/NurisLogo";
import { getResultIndicator } from "@/modules/labs/utils/result-utils";
import DejaVuSans from "@/fonts/DejaVuSans.ttf";


Font.register({
  family: "DejaVu",
  src: DejaVuSans,
});



// Font registration for headings
Font.register({
  family: "Helvetica-Bold",
  fonts: [{ src: "https://fonts.gstatic.com/s/helvetica/v6/84f122f2b289c124.ttf" }],
});

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 11,
    fontFamily: "Helvetica",
    position: "relative",
    backgroundColor: "#fff",
  },
     plainTopSpacer: {
       height: 120,

     },
  header: {
    textAlign: "center",
    marginBottom: 22,
    borderBottom: "1 solid #eee",
    paddingBottom: 10,
  },
  logo: {
    width: 54,
    height: 54,
    marginBottom: 4,
    alignSelf: "center",
  },
  labName: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 2,
    color: "#1e295b",
    letterSpacing: 0.8,
  },
  tagline: {
    fontSize: 12,
    fontStyle: "italic",
    color: "#497ca9",
    marginBottom: 2,
  },
  address: {
    fontSize: 10,
    color: "#777",
    marginBottom: 1,
  },
  contact: {
    fontSize: 10,
    color: "#777",
    marginBottom: 1,
  },
  section: {
    marginBottom: 18,
    padding: 12,
    border: "1 solid #e3e8ef",
    borderRadius: 6,
    backgroundColor: "#f9fbfd",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "bold",
    marginBottom: 7,
    color: "#223366",
    letterSpacing: 1,
    borderBottom: "1 solid #e2e2e2",
    paddingBottom: 3,
  },
  patientGrid: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 2,
  },
  patientItem: {
    flex: 1,
    minWidth: "44%",
    marginBottom: 2,
  },
  label: {
    fontWeight: "bold",
    color: "#374151",
    fontSize: 11,
  },
  value: {
    fontSize: 11,
    color: "#1a222e",
    marginLeft: 3,
  },
  table: {
    marginTop: 14,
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
    width: "33%",
    fontSize: 11,
    paddingRight: 3,
  },
  remarksBlock: {
    marginTop: 22,
    fontSize: 12,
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
  footer: {
    position: "absolute",
    bottom: 22,
    left: 30,
    right: 30,
    textAlign: "center",
    fontSize: 10,
    color: "#666",
    borderTop: "1 solid #eee",
    paddingTop: 6,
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
      bottom: 45,   // Place above footer
      width: 50,    // Adjust size as needed
      opacity: 0.85,
    },
});

export const TestResultPDF = ({
  result,
  branding,
  plainMode = false,
}: {
  result: any;
  branding?: {
    name?: string;
    tagline?: string;
    logoUrl?: string;
    address?: string;
    contact?: string;
    footerNote?: string;
    poweredBy?: string;
  } | null; // <-- Allow null
  plainMode?: boolean;
}) => {
  const patient = result?.patientTest?.patient || {};
  const test = result?.patientTest?.test || {};
  const { formatDate } = useLabFormat();

  // Null-safe branding fields with defaults
  const safeBranding = {
    name: branding?.name || "Lab Name",
    tagline: branding?.tagline || "",
    logoUrl: branding?.logoUrl || "",
    address: branding?.address || "",
    contact: branding?.contact || "",
    footerNote: branding?.footerNote || "",
    poweredBy: branding?.poweredBy || "",
  };

  // --- rest of your code, just replace all branding.field with safeBranding.field ---

  const dob =
    patient?.dob ||
    patient?.dateOfBirth ||
    patient?.dateofbirth ||
    patient?.DOB ||
    "";



  const mainRemark =
    result?.doctorRemarks || result?.findings || result?.remarks || "";
  const remarksLabel =
    !!result?.doctorRemarks
      ? "Doctor's Remarks"
      : !!result?.findings
      ? "Findings"
      : !!result?.remarks
      ? "Remarks"
      : "";

  const reporter =
    result?.reportedBy?.role?.name === "doctor" && result?.reportedBy?.name
      ? `Dr. ${result?.reportedBy?.name}`
      : result?.reportedBy?.name || result?.reportedBy?.email || "Unknown";

  return (
    <Document>
      <Page style={styles.page}>
        {plainMode && <View style={styles.plainTopSpacer} />}
        {/* Letterhead (header/footer) */}
        {!plainMode && (
          <View style={styles.header}>
            {safeBranding.logoUrl && (
              <Image src={safeBranding.logoUrl} style={styles.logo} />
            )}
            <Text style={styles.labName}>{safeBranding.name}</Text>
            {!!safeBranding.tagline && (
              <Text style={styles.tagline}>{safeBranding.tagline}</Text>
            )}
            {!!safeBranding.address && (
              <Text style={styles.address}>{safeBranding.address}</Text>
            )}
            {!!safeBranding.contact && (
              <Text style={styles.contact}>Contact: {safeBranding.contact}</Text>
            )}
          </View>
        )}

        {/* Patient Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Patient Information</Text>
          <View style={styles.patientGrid}>
            <View style={styles.patientItem}>
              <Text>
                <Text style={styles.label}>Patient ID:</Text>
                <Text style={styles.value}>{patient?.patientId || "-"}</Text>
              </Text>
            </View>
            <View style={styles.patientItem}>
              <Text>
                <Text style={styles.label}>Name:</Text>
                <Text style={styles.value}>{patient?.fullName || "-"}</Text>
              </Text>
            </View>
            <View style={styles.patientItem}>
              <Text>
                <Text style={styles.label}>Gender:</Text>
                <Text style={styles.value}>
                  {patient?.gender
                    ? patient.gender.charAt(0).toUpperCase() +
                      patient.gender.slice(1)
                    : "-"}
                </Text>
              </Text>
            </View>
            <View style={styles.patientItem}>
              <Text>
                <Text style={styles.label}>Age:</Text>
                <Text style={styles.value}>{calculateAge(dob)}</Text>
              </Text>
            </View>
            <View style={styles.patientItem}>
              <Text>
                <Text style={styles.label}>Visit Date:</Text>
                <Text style={styles.value}>
                  {result?.createdAt ? formatDate(result.createdAt) : "-"}
                </Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Test Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Test Information</Text>
          <View style={styles.patientGrid}>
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

        {/* Test Parameters Table */}
        {Array.isArray(result?.parameters) && result?.parameters.length > 0 && (
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={styles.cell}>Parameter</Text>
              <Text style={styles.cell}>Result</Text>
              <Text style={styles.cell}>Normal Range</Text>
            </View>
            {result.parameters.map((p: any, i: number) => {
              const { arrow, isOutOfRange } = getResultIndicator(p.value, p.normalRange);
              return (
                <View style={styles.tableRow} key={i}>
                  <Text style={styles.cell}>{p.name}</Text>
                  <Text
                    style={[
                      styles.cell,
                      isOutOfRange && { fontFamily: "DejaVu", fontWeight: "bold", color: "#b91c1c" },
                    ]}
                  >
                    {arrow ? `${arrow} ` : ""}
                    {p.value} {p.unit}
                  </Text>
                  <Text style={styles.cell}>{p.normalRange}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Doctor Remarks / Findings / Remarks */}
        {mainRemark && (
          <View style={styles.remarksBlock}>
            <Text style={styles.remarksTitle}>{remarksLabel}</Text>
            <Text>{(mainRemark || "").replace(/<[^>]*>?/gm, "")}</Text>
          </View>
        )}

        {/* Watermark if unverified */}
        {result?.status === "completed" && !result?.doctorRemarks && (
          <Text style={styles.watermark} fixed>
            UNVERIFIED
          </Text>
        )}

        {/* Reported By */}
        <View style={{ marginTop: 16 }}>
          <Text>
            <Text style={styles.label}>Reported By:</Text>{" "}
            <Text style={styles.value}>{reporter}</Text>
          </Text>
        </View>

        {/* Letterhead Footer */}
        {!plainMode && (
          <View style={styles.footer}>
            <Text>{safeBranding.footerNote}</Text>
          </View>
        )}

        {/* Small watermark logo, bottom right, above footer */}
        <Image src={NurisLogoBase64} style={styles.watermarkLogo} fixed />

        {/* Page Number */}
        <View style={styles.pageNumber} fixed>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
};

