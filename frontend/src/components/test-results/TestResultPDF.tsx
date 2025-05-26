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

// Optional: custom font or branding
Font.register({
  family: "Helvetica-Bold",
  fonts: [
    { src: "https://fonts.gstatic.com/s/helvetica/v6/84f122f2b289c124.ttf" },
  ],
});

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 11,
    fontFamily: "Helvetica",
    position: "relative",
  },
  header: {
    textAlign: "center",
    marginBottom: 20,
    borderBottom: "1 solid #ccc",
    paddingBottom: 6,
  },
  logo: {
    width: 50,
    height: 50,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 6,
    borderBottom: "1 solid #ccc",
    paddingBottom: 4,
  },
  labName: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  tagline: {
    fontSize: 12,
    fontStyle: "italic",
    marginBottom: 4,
  },
  horizontalBlock: {
    marginBottom: 12,
    padding: 6,
    border: "1 solid #ddd",
    borderRadius: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 10,
  },
  item: {
    flex: 1,
  },
  label: {
    fontWeight: "bold",
    marginRight: 4,
  },
  table: {
    marginTop: 12,
    border: "1 solid #ccc",
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #ccc",
    padding: 4,
  },
  tableHeader: {
    fontWeight: "bold",
    backgroundColor: "#f0f0f0",
  },
  cell: {
    width: "25%",
  },
  remarks: {
    marginTop: 20,
    fontSize: 12,
    lineHeight: 1.5,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 30,
    right: 30,
    textAlign: "center",
    fontSize: 10,
    color: "#666",
    borderTop: "1 solid #ccc",
    paddingTop: 4,
  },
  pageNumber: {
    position: "absolute",
    fontSize: 10,
    bottom: 10,
    right: 30,
  },
  watermark: {
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%) rotate(-30deg)",
    fontSize: 42,
    opacity: 0.1,
    fontWeight: "extrabold",
    color: "#000",
    textTransform: "uppercase",
  },
});

export const TestResultPDF = ({
  result,
  branding,
}: {
  result: any;
  branding: {
    name: string;
    tagline?: string;
    logoUrl?: string;
    address?: string;
    contact?: string;
    footerNote: string;
    poweredBy: string;
  };
}) => {
  // Defensive check: Prevent crash if branding is missing
  if (!branding) {
    return (
      <Document>
        <Page style={styles.page}>
          <Text>Lab Info data missing. Please reload/contact admin.</Text>
        </Page>
      </Document>
    );
  }
  const patient = result?.patientTest?.patient || {};
  const test = result?.patientTest?.test || {};
  const { formatDate } = useLabFormat();
  const reporter =
    result?.reportedBy?.role?.name === "doctor" && result?.reportedBy?.name
      ? `Dr. ${result?.reportedBy?.name}`
      : result?.reportedBy?.name || result?.reportedBy?.email || "Unknown";

  // -- THE PATCH: Always wrap in <Text>, never double render tagline, skip if empty
  return (
    <Document>
      <Page style={styles.page}>
        {/* Branding Header */}
        <View style={styles.header}>
          {branding.logoUrl && (
            <Image src={branding.logoUrl} style={styles.logo} />
          )}
          <Text style={styles.labName}>{branding.name || "Lab Name"}</Text>
          {!!branding.tagline && branding.tagline.trim() !== "" && (
            <Text style={styles.tagline}>{branding.tagline}</Text>
          )}
          {!!branding.address && branding.address.trim() !== "" && (
            <Text>{branding.address}</Text>
          )}
          {!!branding.contact && branding.contact.trim() !== "" && (
            <Text>Contact: {branding.contact}</Text>
          )}
        </View>

        {/* Patient Info */}
        <View style={styles.horizontalBlock}>
          <Text style={styles.sectionTitle}>Patient Information</Text>
          <View style={styles.row}>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Patient ID:</Text>{" "}
                {patient?.patientId || "-"}
              </Text>
            </View>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Name:</Text>{" "}
                {patient?.fullName || "-"}
              </Text>
            </View>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Gender:</Text>{" "}
                {patient?.gender
                  ? patient.gender.charAt(0).toUpperCase() +
                    patient.gender.slice(1)
                  : "-"}
              </Text>
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Age:</Text>{" "}
                {calculateAge(patient?.dob)}
              </Text>
            </View>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Visit Date:</Text>{" "}
                {result?.createdAt ? formatDate(result.createdAt) : "-"}
              </Text>
            </View>
          </View>
        </View>

        {/* Test Info */}
        <View style={styles.horizontalBlock}>
          <Text style={styles.sectionTitle}>Test Information</Text>
          <View style={styles.row}>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Test Name:</Text>{" "}
                {test?.testName || "-"}
              </Text>
            </View>
            <View style={styles.item}>
              <Text>
                <Text style={styles.label}>Test Type:</Text>{" "}
                {test?.domain || test?.testType || "-"}
              </Text>
            </View>
          </View>
        </View>

        {/* Parameters Table */}
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={styles.cell}>Parameter</Text>
            <Text style={styles.cell}>Result</Text>
            <Text style={styles.cell}>Normal Range</Text>
          </View>
          {result?.parameters?.map((p: any, i: number) => (
            <View style={styles.tableRow} key={i}>
              <Text style={styles.cell}>{p.name}</Text>
              <Text style={styles.cell}>
                {p.value} {p.unit}
              </Text>
              <Text style={styles.cell}>{p.normalRange}</Text>
            </View>
          ))}
        </View>

        {result?.status === "completed" && !result?.doctorRemarks && (
          <Text style={styles.watermark} fixed>
            UNVERIFIED
          </Text>
        )}

        {/* Doctor Remarks */}
        {result?.doctorRemarks && (
          <View style={styles.remarks}>
            <Text style={styles.sectionTitle}>Doctor's Remarks</Text>
            <Text>
              {(result.doctorRemarks || "").replace(/<[^>]*>?/gm, "")}
            </Text>
          </View>
        )}

        {/* Reported By */}
        <View style={{ marginTop: 12 }}>
          <Text>
            <Text style={styles.label}>Reported By:</Text> {reporter}
          </Text>
        </View>

        {/* Footer Branding */}
        <View style={styles.footer}>
          <Text>{branding.footerNote || ""}</Text>
          <Text>{branding.poweredBy || ""}</Text>
        </View>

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
