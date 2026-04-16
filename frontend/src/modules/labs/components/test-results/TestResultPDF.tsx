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
import { NurrixLogoBase64 } from "@/constants/NurrixLogo";
import {
  buildPatientContext,
  getResultIndicator,
  type PatientContext,
} from "@/modules/labs/utils/result-utils";
import { htmlToPdfElements } from "@/modules/labs/utils/htmlToPdfElements";

import { LetterheadPDFHeader, LetterheadPDFFooter, LetterheadPDFWatermark } from "@/modules/labbranding/pdf/LetterheadPDF";
import {
  ReportDesignerPDFRenderer,
  getReportDesignerTemplateMetrics,
} from "@/modules/labbranding/pdf/ReportDesignerPDFRenderer";
import { registerPDFFonts } from "@/lib/pdfFonts";
import {
  getFooterLogos,
  isValidLogoUrl,
  LOGO_SIZE_MAP,
  normalizeLetterheadConfig,
} from "@/modules/labbranding/utils/Letterheadconfig";
import { Footer } from "react-day-picker";
import { PDFTrendGraph, PDFProfileGraph } from "../graph/PDFGraphComponents";
import { buildGraphData, GraphPoint } from "../../utils/graph-utils";
import { CultureReportSection } from "../reports/CultureReportSection";

// ✅ Fonts register

registerPDFFonts();

// ✅ OPTIMIZED CONSTANTS - Space saving without compromising look
const PAGE_MARGIN_HORIZONTAL = 20;  // Was 30 → Save 20px
const HEADER_SPACE = 100;           // Was 150 → Save 50px
const FOOTER_HEIGHT = 35;           // Was 40 → Save 5px
const DOCTORS_ROW_BOTTOM = FOOTER_HEIGHT + 15;
const LOGOS_ROW_BOTTOM = DOCTORS_ROW_BOTTOM + 44;

export const styles = StyleSheet.create({
  page: {
    padding: 10,
    fontSize: 10,
    paddingTop: 4,
    paddingBottom: FOOTER_HEIGHT + 30,
    paddingLeft: PAGE_MARGIN_HORIZONTAL,
    paddingRight: PAGE_MARGIN_HORIZONTAL,
    position: "relative",
    backgroundColor: "#fff",
  },

  watermarkCenterLogo: {
    position: "absolute",
    top: "45%",
    left: "40%",
    width: 200,
    opacity: 0.08,
    transform: "translate(-50%, -50%)",
  },

  // ✅ OPTIMIZED SECTION - Tighter spacing
  section: {
    marginBottom: 3,        // Was 5 → Save 2px per section
    padding: 3,             // Was 4 → Save 2px vertical = 4px total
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
    gap: 1.5,              // Was 2 → Save 0.5px per gap
  },

  patientHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 3,       // Was 4 → Save 1px
  },

  patientRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 1.5,     // Was 2 → Save 0.5px per row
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

  reporter: {
    fontSize: 7,
    color: "#000000ff",
    marginLeft: 2,
  },

  qrCodeWrapper: {
    alignItems: "center",
    justifyContent: "center",
    padding: 3,            // Was 4
    border: "1 solid #e2e8f0",
    borderRadius: 6,
    backgroundColor: "#ffffff",
  },

  qrCode: {
    width: 50,             // Was 50 → Save vertical space
    height: 50,
  },

  qrCodeLabel: {
    fontSize: 6,
    color: '#000000ff',
    textAlign: 'center',
    marginTop: 1,          // Was 2
    fontWeight: 'bold',
  },

  testInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
    marginTop: 2,
  },

  // ✅ OPTIMIZED TABLE - Tighter rows
  table: {
    marginTop: 3,          // Was 4
    border: "0.5 solid #000",
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "#ffffff",
    width: "100%",
  },

  tableRow: {
    flexDirection: "row",
    borderBottom: "0.25 solid #000000",
    minHeight: 16,         // ✅ Was 17 → Save 2px × 17 rows = 34px!
    alignItems: "stretch",
  },

  tableRowLast: {
    borderBottom: "none",
  },

  tableHeader: {
    backgroundColor: "#f1f5f9",
    borderBottom: "1 solid #000",
    minHeight: 26,         // Was 28 → Save 2px
  },

  tableHeaderCell: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#000000ff",
    textAlign: "center",
    paddingVertical: 3,    // Was 4 → Save 2px per header
    justifyContent: "center",
    alignItems: "center",
  },

  parameterCell: {
    width: "26%",
    fontSize: 9,
    fontWeight: "600",
    color: "#000000ff",
    paddingLeft: 5,        // Was 6
    paddingRight: 2,
    paddingVertical: 2,
    textAlign: "left",
    justifyContent: "center",
  },

  currentValueCell: {
    width: "18%",
    paddingHorizontal: 2,
    paddingVertical: 3,    // Was 4
    textAlign: "center",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },

  valueText: {
    fontSize: 11,
    fontWeight: "bold",
    textAlign: "center",
  },

  unitCell: {
    width: "12%",
    paddingHorizontal: 1,
    paddingVertical: 3,    // Was 4
    textAlign: "center",
    justifyContent: "center",
    alignItems: "center",
  },

  unitText: {
    fontSize: 8,
    textAlign: "center",
  },

  previousValueCell: {
    width: "12%",
    paddingHorizontal: 1,
    paddingVertical: 3,    // Was 4
    textAlign: "center",
    justifyContent: "center",
    alignItems: "center",
  },

  previousValueText: {
    fontSize: 8,
    textAlign: "center",
    color: "#000000ff",
  },

  normalRangeCell: {
    paddingHorizontal: 2,
    paddingVertical: 3,    // Was 4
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

  // ✅ OPTIMIZED GROUP HEADER - Tighter spacing
  groupHeaderContainer: {
    backgroundColor: "#f8fafc",
    borderLeft: "3 solid #000000ff",
    paddingVertical: 4,    // Was 6 → Save 4px per group
    paddingHorizontal: 10, // Was 12
    marginTop: 2,          // Was 6
    marginBottom: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,                // Was 6
  },

  groupTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#1e293b",
    flex: 1,
  },

  remarksBlock: {
    marginTop: 2,          // Was 6
    marginBottom: 1,       // Was 9
    fontSize: 9,
    lineHeight: 1.2,       // Was 1.5 → Tighter line spacing
    backgroundColor: "#f5f7fb",
    border: "0.5 solid #e2e2e2",
    borderRadius: 1,
    padding: 3,            // Was 6
  },

  remarksTitle: {
    fontWeight: "bold",
    fontSize: 10,
    color: "#000000ff",
    marginBottom: 1.5,
  },

  doctorsRow: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: FOOTER_HEIGHT + 2.5,
    flexDirection: "row",
    justifyContent: "flex-start",
    gap: 30,
    backgroundColor: '#fff',
    paddingVertical: 6,
    borderTop: "1 solid #eee",
  },

  interpretationSection: {
    marginTop: 6,
    paddingTop: 4,
    borderTop: "0.5 solid #000",
  },

  interpretationTitle: {
    fontSize: 10,
    fontWeight: "bold",
    marginBottom: 3,
  },

  interpretationContent: {
    fontSize: 9,
    lineHeight: 1.3,
    marginBottom: 2,
  },

  technicalLine: {
    fontSize: 7.5,
    color: "#555",
    marginTop: 2,
  },
  graphsSection: {
    marginTop: 10,
    marginBottom: 10,
    padding: 5,
    borderTop: "0.5 solid #ddd",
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
    right: 5,
    bottom: 5,
    width: 30,
    opacity: 0.85,
  },
});

// Time format on Report
const formatTimeValue = (value?: string) => {
  if (!value) return value;

  const parts = value.split(":");
  if (parts.length !== 2) return value;

  const minutes = parseInt(parts[0], 10);
  const seconds = parseInt(parts[1], 10);

  if (seconds === 0) return `${minutes} minutes`;

  return `${minutes} minutes ${seconds} sec`;
};

const calculateColumnWidths = (
  previousResultsCount: number,
  showUnitColumn: boolean,
  showRangeColumn: boolean
) => {
  const base = {
    parameter: 26,
    currentValue: 18,
    unit: showUnitColumn ? 12 : 0,
    previousValue: 12,
  };

  const usedPreviousWidth = previousResultsCount * base.previousValue;

  const fixedUsed =
    base.parameter +
    base.currentValue +
    base.unit +
    usedPreviousWidth;

  const remaining = 100 - fixedUsed;

  return {
    parameter: `${base.parameter}%`,
    currentValue: `${base.currentValue}%`,
    unit: `${base.unit}%`,
    previousValue: `${base.previousValue}%`,
    normalRange: showRangeColumn ? `${remaining}%` : "0%",
  };
};

const groupedParameters = (parameters: any[]) => {
  return parameters.reduce((acc, param) => {
    const group = param.group?.trim() || "General";
    if (!acc[group]) acc[group] = [];
    acc[group].push(param);
    return acc;
  }, {} as Record<string, any[]>);
};

// ✅ OPTIMIZED PARAMETER TABLE
const EnhancedParameterTable = ({ result, previousResults = [], formatters, patientContext }: {
  result: any;
  previousResults?: any[];
  patientContext?: PatientContext;
  formatters: { // ✅ Add type
    formatDate: (date: Date | string) => string;
    formatDateTime: (date: Date | string) => string;
  };
}) => {
  const MAX_PREVIOUS_RESULTS = 3;
  const { formatDate, formatDateTime } = formatters;
  // ------ Report pay -/range & unit hide  kro
  const isValidField = (value?: any) => {
    if (!value) return false;
    if (typeof value === "string" && value.trim() === "") return false;
    if (typeof value === "string" && value.trim() === "-") return false;
    return true;
  };
  const allParams = result.parameters || [];
  const previousResultsLimited = (previousResults || []).slice(0, MAX_PREVIOUS_RESULTS);
  const previousParameterMaps = previousResultsLimited.map(
    (prev: any) =>
      new Map((prev.parameters || []).map((pp: any) => [pp.name, pp]))
  );

  const showUnitColumn = allParams.some(p => isValidField(p.unit));
  const showRangeColumn = allParams.some(p => isValidField(p.normalRange));
  const previousCount = previousResultsLimited.length;

  const columnWidths = calculateColumnWidths(
    previousCount,
    showUnitColumn,
    showRangeColumn
  );
  const grouped = groupedParameters(result.parameters || []);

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
        {showUnitColumn && (
          <Text style={[styles.tableHeaderCell, { width: columnWidths.unit }]}>
            Unit
          </Text>
        )}

        {previousResultsLimited.map((pr, i) => (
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

        {showRangeColumn && (
          <Text style={[styles.tableHeaderCell, { width: columnWidths.normalRange }]}>
            Normal Range
          </Text>
        )}
      </View>

      {/* Table Body */}
      {Object.entries(grouped as Record<string, any[]>).map(
        ([groupName, params]) => (
          <View key={groupName} wrap={false}>
            {/* Group Heading */}
            {groupName !== "General" && (
              <View style={styles.groupHeaderContainer}>
                <Text style={styles.groupTitle}>{groupName}</Text>
              </View>
            )}

            {params.map((param: any, idx: number) => {
              let displayValue = String(param.value ?? "")
                .replace(/[↑↓→←▲▼]/g, "")
                .trim();

              if (displayValue.includes(":")) {
                displayValue = formatTimeValue(displayValue);
              }
              const { arrow, isOutOfRange, showArrow } = getResultIndicator(
                param.value,
                param.normalRange,
                patientContext
              );
              // const hasGenderRanges = /male.*female|female.*male/i.test(param.normalRange);
              const isLastRow = idx === params.length - 1;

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

                  {/* Current Value */}
                  <View style={[styles.currentValueCell, { width: columnWidths.currentValue }]}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>

                      <Text
                        style={[
                          styles.valueText,
                          //{ fontSize: param.valueType === "text" ? 9 : 11 },
                          { fontSize: 9 },
                          isOutOfRange
                            ? { fontFamily: "DejaVu", color: "#000000ff", fontWeight: "bold" }
                            : { fontFamily: "LiberationSans", color: "#000000ff", fontWeight: "bold" }
                        ]}
                      >
                        {displayValue}
                      </Text>

                      {/* smaller fixed arrow slot */}
                      <View style={{ width: 6, alignItems: "center" }}>
                        {showArrow && (
                          <Text style={{ fontFamily: "DejaVu", fontSize: 10 }}>
                            {arrow}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Unit */}
                  {showUnitColumn && (
                    <View style={[styles.unitCell, { width: columnWidths.unit }]}>
                      {isValidField(param.unit) && (
                        <Text style={styles.unitText}>
                          {param.unit}
                        </Text>
                      )}
                    </View>
                  )}

                  {/* Previous Results */}
                  {previousResultsLimited.map((_, pi) => {
                    const foundPrev = previousParameterMaps[pi].get(param.name);
                    const displayPrevValue = String(foundPrev?.value ?? "")
                      .replace(/[↑↓→←▲▼]/g, "")
                      .trim();
                    const prevIsNumeric =
                      foundPrev && !isNaN(parseFloat(String(foundPrev.value).replace(/[<>=]/g, "")));
                    const prevResult = foundPrev
                      ? getResultIndicator(
                        foundPrev.value,
                        foundPrev.normalRange || param.normalRange,
                        patientContext
                      )
                      : null;

                    return (
                      <View key={pi} style={[styles.previousValueCell, { width: columnWidths.previousValue }]}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>

                          {/* value */}
                          <Text
                            style={[
                              styles.previousValueText,
                              prevIsNumeric && prevResult
                                ? {
                                  fontFamily: prevResult.isOutOfRange ? "DejaVu" : "LiberationSans",
                                  color: "#000000ff",
                                }
                                : { fontFamily: "LiberationSans", color: "#000000ff" },
                            ]}
                          >
                            {foundPrev ? `${displayPrevValue}` : "-"}
                          </Text>

                          {/* fixed arrow slot */}
                          <View style={{ width: 5, alignItems: "center", marginLeft: 1 }}>
                            {prevIsNumeric && prevResult?.showArrow && (
                              <Text style={{ fontFamily: "DejaVu", fontSize: 9 }}>
                                {prevResult.arrow}
                              </Text>
                            )}
                          </View>

                        </View>
                      </View>
                    );
                  })}

                  {/* Normal Range */}
                  {showRangeColumn && (
                    <View style={[styles.normalRangeCell, { width: columnWidths.normalRange }]}>
                      {isValidField(param.normalRange) &&
                        param.normalRange
                          .split(/[\n;]+|,\s*(?=[A-Za-z])/)
                          .map(line => line.trim())
                          .filter(Boolean)
                          .map((line, index) => (
                            <Text key={index} style={styles.normalRangeText}>
                              {line}
                            </Text>
                          ))}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )
      )}
    </View>
  );
};




const WatermarkLogo = ({ plainMode }) => (
  <Image
    src={NurrixLogoBase64}
    style={{
      ...styles.watermarkLogo,
      bottom: plainMode ? 75 : 5
    }}
    fixed
  />
);
// Authority Logo on report
const ReportBottomLogos = ({ logos, logosRowBottom }: { logos: any[]; logosRowBottom?: number }) => {
  if (!logos?.length) return null;

  return (
    <View
      style={{
        position: "absolute",
        right: 25,
        bottom: logosRowBottom ?? LOGOS_ROW_BOTTOM,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff",
        paddingHorizontal: 2,
        paddingVertical: 2,
      }}
    >
      {logos.map((slot, i) => {
        const size = LOGO_SIZE_MAP[slot.size];
        return (
          <Image
            key={slot.id || i}
            src={slot.url}
            style={{
              width: size.width,
              maxHeight: size.maxHeight,
              marginLeft: i === 0 ? 0 : 4,
            }}
          />
        );
      })}
    </View>
  );
};
const DoctorsRow = ({ doctors, plainMode, doctorsRowBottom }: { doctors: any[]; plainMode: boolean; doctorsRowBottom?: number }) => {
  const count = doctors.length;
  const widthPercent = count === 1 ? "25%" : `${100 / count}%`;

  // Adaptive font sizing for many doctors
  const isCompact = count >= 5;
  const isVeryCompact = count >= 7;
  const nameFontSize = isVeryCompact ? 7 : isCompact ? 8 : 9;
  const qualFontSize = isVeryCompact ? 6 : isCompact ? 7 : 8.2;
  const pmdcFontSize = isVeryCompact ? 5.5 : isCompact ? 6 : 7;
  const rowMinHeight = isVeryCompact ? 28 : isCompact ? 32 : 38;

  return (
    <View
      style={{
        position: "absolute",
        bottom: plainMode ? FOOTER_HEIGHT + 5 : (doctorsRowBottom ?? DOCTORS_ROW_BOTTOM),
        left: 25,
        right: 25,
        flexDirection: "row",
        justifyContent: "flex-start",
        alignItems: "flex-start",
        borderTop: "1 solid #ddd",
        paddingTop: 6,
        backgroundColor: "#fff",
      }}
    >
      {doctors.map((doc, i) => (
        <View
          key={i}
          style={{
            width: widthPercent,
            minHeight: rowMinHeight,
            alignItems: "center",
            paddingHorizontal: isCompact ? 1 : 2,
          }}
        >
          <Text
            style={{
              fontSize: nameFontSize,
              fontFamily: "LiberationSans",
              fontWeight: "bold",
              textAlign: "center",
            }}
          >
            {doc.name}
          </Text>

          {doc.qualification?.length > 0 && (
            <Text
              style={{
                fontSize: qualFontSize,
                fontFamily: "LiberationSans",
                textAlign: "center",
                marginTop: 2,
              }}
            >
              {doc.qualification.join(", ")}
            </Text>
          )}

          {doc.pmdcNumber && (
            <Text
              style={{
                fontSize: pmdcFontSize,
                textAlign: "center",
                marginTop: 2,
              }}
            >
              PMDC: {doc.pmdcNumber}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
};

const formatPrintedTime = (dateString: string) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  };
  return date.toLocaleString("en-US", options);
};

interface TestResultPDFProps {
  result: any;
  previousResults?: any[];
  branding?: any;
  qrImage?: string;
  printedMeta?: { printedBy: string; printedAt: string };
  plainMode?: boolean;
  plainSpacing?: {
    top: number;
    bottom: number;
  };
  doctors?: Array<{ name: string; qualification?: string[]; pmdcNumber?: string }>;
  showComparison?: boolean;
  formatters: {
    formatDate: (date: Date | string) => string;
    formatDateTime: (date: Date | string) => string;
    sampleCollectionEnabled: boolean;
    sampleCollectionMode: "disabled" | "basic" | "advanced";
  };
}

export const TestResultPDFContent = ({
  result,
  previousResults = [],
  branding,
  plainMode = false,
  plainSpacing,
  doctors = [],
  qrImage,
  printedMeta,
  showComparison = true,
  formatters,
}: TestResultPDFProps) => {
  const patient = result?.patientTest?.patient || {};
  const test = result?.patientTest?.test || {};
  const { formatDate, formatDateTime, sampleCollectionEnabled, sampleCollectionMode } = formatters;
  const finalDoctors = doctors;
  const graphResult = test?.showGraph
    ? buildGraphData(result, previousResults, result?.patientTest?.test?.testName)
    : null;

  const letterheadConfig = normalizeLetterheadConfig(branding ?? {}, branding?._id ?? "unknown");
  const designerTemplateMetrics = getReportDesignerTemplateMetrics(letterheadConfig, branding);
  const useEnhancedDesignerTemplate = !plainMode && designerTemplateMetrics.enabled;
  const footerLogos = useEnhancedDesignerTemplate
    ? []
    : getFooterLogos(letterheadConfig.logoSlots, true).filter((s) =>
      isValidLogoUrl(s.url)
    );

  const dob = patient?.dateOfBirth
    ? patient.dateOfBirth
    : patient?.dobPrecision === "year" && patient?.birthYear
      ? new Date(`${patient.birthYear}-01-01T00:00:00.000Z`).toISOString()
      : "";
  const normalizedGender =
    typeof patient?.gender === "string"
      ? patient.gender.trim().toLowerCase()
      : "";
  const patientGender =
    normalizedGender === "male" || normalizedGender === "female"
      ? (normalizedGender as "male" | "female")
      : undefined;
  const ageInDaysFromDob = dob
    ? Math.floor((Date.now() - new Date(dob).getTime()) / 86400000)
    : undefined;
  const patientContext = buildPatientContext({
    gender: patientGender,
    ageDays:
      ageInDaysFromDob !== undefined && ageInDaysFromDob >= 0
        ? ageInDaysFromDob
        : undefined,
  });

  const noInterpretationRequired = result?.noInterpretationRequired === true;
  const doctorRemarksText = typeof result?.doctorRemarks === "string"
    ? result.doctorRemarks.trim()
    : "";

  const findingsText = typeof result?.findings === "string"
    ? result.findings.trim()
    : "";

  // ✅ Only show Doctor's Remarks if doctorRemarks actually has content
  // ✅ If approved_without_remark, show a short status line (optional) OR nothing
  const mainRemark = doctorRemarksText || findingsText || "";
  const remarksLabel =
    doctorRemarksText.length > 0
      ? "Doctor's Remarks"
      : findingsText.length > 0
        ? "Findings"
        : "";

  const user = result?.reportedBy;
  const reporter =
    user?.role?.name === "doctor" && user?.name
      ? `Dr. ${user.name}`
      : user?.jobTitle && user?.name
        ? `${user.name} (${user.jobTitle})`
        : user?.name
          ? user.name
          : "Lab Tech";

  const status = result?.patientTest?.status || result?.status || "-";
  const showWatermark = branding?.showUnverifiedWatermark;

  const testType = test?.testType || test?.domain || "";
  const isRadiology = testType.toLowerCase() === "radiology";

  const isSampleBasic =
    sampleCollectionMode === "basic" && !isRadiology;

  const isSampleAdvanced =
    sampleCollectionMode === "advanced" && !isRadiology;

  const isApproved =
    result?.status === "approved" ||
    result?.patientTest?.status === "approved";

  const shouldShowUnverified =
    showWatermark &&
    !isApproved &&
    status === "completed";

  const normalizedStatus = (status || "").toLowerCase();

  const hasReporter =
    (normalizedStatus === "completed" || normalizedStatus === "approved") &&
    typeof reporter === "string" &&
    reporter.trim().length > 0;


  const renderContent = () => (
    <>
      {/* Patient Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Patient Information</Text>

        <View style={styles.patientHeaderRow}>
          <View style={styles.patientGrid}>
            {patient.mrNo && patient.mrNo.length > 0 && (
              <View style={styles.patientRow}>
                <View style={styles.patientItem}>
                  <Text style={styles.label}>MR No:</Text>
                  <Text style={styles.value}>{patient.mrNo}</Text>
                </View>
              </View>
            )}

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

            {(patient?.contactNumber || patient?.idNumber) && (
              <View style={styles.patientRow}>
                {patient?.contactNumber && (
                  <View style={styles.patientItem}>
                    <Text style={styles.label}>Mobile:</Text>
                    <Text style={styles.value}>{patient.contactNumber}</Text>
                  </View>
                )}

                {patient?.idNumber && (
                  <View style={styles.patientItem}>
                    <Text style={styles.label}>
                      {patient?.idType?.toUpperCase() === "PASSPORT" ? "Passport No:" : "CNIC:"}
                    </Text>
                    <Text style={styles.value}>{patient.idNumber}</Text>
                  </View>
                )}
              </View>
            )}

            <View style={styles.patientRow}>
              <View style={styles.patientItem}>
                <Text style={styles.label}>Referred By:</Text>
                <Text style={styles.value}>
                  {result?.patientTest?.referredByName ||
                    result?.patientTest?.referredDoctorId?.doctorName ||
                    "-"}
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

            {(isSampleBasic || isSampleAdvanced) && (
              <View style={styles.patientRow}>
                <View style={styles.patientItem}>
                  <Text>
                    <Text style={styles.label}>Collected At: </Text>
                    <Text style={styles.value}>
                      <Text style={styles.value}>
                        {isSampleBasic
                          ? (result?.patientTest?.sampleCollectionType || "Lab")
                          : (result?.sampleCollection?.collectionSpot || "Lab")}
                      </Text>
                    </Text>
                  </Text>
                </View>

                {isSampleAdvanced && (
                  <View style={styles.patientItem}>
                    <Text>
                      <Text style={styles.label}>Sample Time: </Text>
                      <Text style={styles.value}>
                        {result?.sampleCollection?.createdAt
                          ? formatDateTime(result.sampleCollection.createdAt)
                          : "-"}
                      </Text>
                    </Text>
                  </View>
                )}
              </View>
            )}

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

          {/* QR Code */}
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
              <Text style={styles.label}>Category:</Text>
              <Text style={styles.value}>
                {test?.testCategory || "-"}
              </Text>
            </Text>
          </View>
        </View>
      </View>

      {/* Parameter Table */}
      {Array.isArray(result?.parameters) && result.parameters.length > 0 && (
        <EnhancedParameterTable
          result={result}
          previousResults={previousResults}
          patientContext={patientContext}
          formatters={formatters}
        />
      )}

      {/* Culture & Sensitivity Report */}
      {result?.cultureData && (
        <CultureReportSection cultureData={result.cultureData} />
      )}

      {/* Remarks */}
      {mainRemark && (
        <View>
          <Text style={styles.remarksTitle}>{remarksLabel}</Text>
          {htmlToPdfElements(mainRemark)}
        </View>
      )}

      {/* Watermark */}
      {shouldShowUnverified && (
        <Text style={styles.watermark} fixed>
          UNVERIFIED
        </Text>
      )}

      {/* Graphs in PDF */}
      {graphResult && (
        <View style={styles.graphsSection}>
          {graphResult.mode === 'profile' && (
            <PDFProfileGraph data={graphResult.graphs[0]} />
          )}

          {graphResult.mode === 'trend' && (
            graphResult.graphs.map(g => (
              <PDFTrendGraph key={g.label} data={g} />
            ))
          )}
        </View>
      )}

      {/* Clinical Interpretation */}

      {(test?.hasClinicalInterpretation ?? true) && test?.clinicalInterpretationHtml && (
        <View style={styles.interpretationSection}>
          <Text style={styles.interpretationTitle}>
            Clinical Interpretation
          </Text>

          <View style={styles.interpretationContent}>
            {htmlToPdfElements(test.clinicalInterpretationHtml)}
          </View>
        </View>
      )}
      {/* Reported By */}
      {hasReporter && (
        <View style={{ marginTop: 2 }}>
          <Text>
            <Text style={styles.label}>
              {isApproved ? "Approved By:" : "Prepared By:"}{" "}
            </Text>
            <Text style={styles.reporter}>
              {reporter}
            </Text>
          </Text>
        </View>
      )}
    </>
  );

  const resolvedPlainSpacing = {
    top: plainSpacing?.top ?? 135,
    bottom: plainSpacing?.bottom ?? 10,
  };

  // Dynamic footer spacing for NGO layouts
  const isNGOFooter = letterheadConfig?.welfare?.enabled &&
    (letterheadConfig.welfare?.footer?.showAddress || letterheadConfig.welfare?.footer?.showContactBar);
  const effectiveFooterHeight = useEnhancedDesignerTemplate
    ? Math.max(designerTemplateMetrics.footerHeightPt, FOOTER_HEIGHT)
    : (isNGOFooter ? FOOTER_HEIGHT + 35 : FOOTER_HEIGHT);
  const effectiveDoctorsBottom = effectiveFooterHeight + 15;
  const effectiveLogosBottom = effectiveDoctorsBottom + 44;

  // Dynamic paddingBottom based on what's displayed
  let dynamicBottomPad = effectiveFooterHeight + 15;
  if (finalDoctors.length > 0) {
    dynamicBottomPad = effectiveDoctorsBottom + 44;
  }
  if (!plainMode && footerLogos.length > 0) {
    dynamicBottomPad = Math.max(dynamicBottomPad, effectiveLogosBottom + 50);
  }

  const getPageStyle = (plainMode: boolean) => {
    const result = {
      ...styles.page,
      paddingTop: plainMode
        ? resolvedPlainSpacing.top
        : useEnhancedDesignerTemplate
          ? Math.max(designerTemplateMetrics.headerHeightPt + 12, 24)
          : styles.page.paddingTop,
      paddingBottom: plainMode
        ? resolvedPlainSpacing.bottom + (effectiveFooterHeight + 30)
        : dynamicBottomPad,
    };

    return result;
  };

  return (
    <Page style={getPageStyle(plainMode)}>
      {useEnhancedDesignerTemplate ? (
        <ReportDesignerPDFRenderer config={letterheadConfig} branding={branding} />
      ) : (
        !plainMode && <LetterheadPDFHeader config={letterheadConfig} isInvoice={false} />
      )}
      {renderContent()}

      {printedMeta && (
        <View style={{ marginTop: 2.5 }}>
          <Text style={{ fontSize: 6, color: "#333", textAlign: "left" }}>
            Printed By: {printedMeta.printedBy}
          </Text>
          <Text style={{ fontSize: 6, color: "#333", textAlign: "left" }}>
            Printed At: {formatPrintedTime(printedMeta.printedAt)}
          </Text>
        </View>
      )}

      {/* Lab Logos */}
      {!plainMode && !useEnhancedDesignerTemplate && footerLogos.length > 0 && (
        <ReportBottomLogos logos={footerLogos} logosRowBottom={effectiveLogosBottom} />
      )}
      {/* Doctor Names */}
      {!plainMode && finalDoctors.length > 0 && (
        <DoctorsRow doctors={finalDoctors} plainMode={plainMode} doctorsRowBottom={effectiveDoctorsBottom} />
      )}

      {!useEnhancedDesignerTemplate && <LetterheadPDFWatermark config={letterheadConfig} />}

      <WatermarkLogo plainMode={plainMode} />
      {!plainMode && !useEnhancedDesignerTemplate && (
        <LetterheadPDFFooter config={letterheadConfig} isInvoice={false} />
      )}
      {/*{plainMode && <View style={{ height: FOOTER_HEIGHT }} />}*/}
    </Page>
  );
};

export const TestResultPDF = (props) => (
  <Document>
    <TestResultPDFContent {...props} />
  </Document>
);
