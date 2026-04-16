import React from "react";
import { Image, Text, View } from "@react-pdf/renderer";
import { PDF_FONTS } from "@/lib/pdfFonts";
import type {
  LetterheadConfig,
  ReportDesignerElement,
  ReportDesignerFooterType,
  ReportDesignerLogoChoice,
  ReportDesignerRegion,
} from "../utils/Letterheadconfig";
import { decideUrduRenderForPDF, stabilizeUrduLineForRender } from "../utils/Letterheadconfig";

const PX_TO_PT = 0.75;
const DEFAULT_PAGE_WIDTH_PT = 595.28;
const DEFAULT_PAGE_HEIGHT_PT = 841.89;
const FALLBACK_PAGE_WIDTH_PX = 794;
const FALLBACK_PAGE_HEIGHT_PX = 1123;

type LabDataFields = {
  labNameEnglish: string;
  labNameUrdu: string;
  tagline: string;
  address: string;
  contact: string;
  email: string;
  footerNote: string;
};

type LogoUrls = {
  primary: string;
  affiliated: string;
  ngo: string;
};

type TemplateMetrics = {
  enabled: boolean;
  headerHeightPt: number;
  footerHeightPt: number;
};

type RenderContext = {
  config: LetterheadConfig;
  branding?: Record<string, any>;
  labFields: LabDataFields;
  logoUrls: LogoUrls;
  availableWidthPx: number;
};

function compactStyle<T extends Record<string, unknown>>(style: T): T {
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined && value !== null)
  ) as T;
}

function pxToPt(value?: number) {
  return Math.max(0, value ?? 0) * PX_TO_PT;
}

function normalizeText(text?: string) {
  return (text ?? "").trim().replace(/\s+/g, " ");
}

/**
 * Returns the trimmed string if non-empty, otherwise null.
 * Use this before placing any dynamic value inside a react-pdf <Text> child,
 * or to decide whether to render a <Text> at all.
 */
function safePdfText(value?: string | null): string | null {
  if (value == null) return null;
  const s = String(value).trim();
  return s.length > 0 ? s : null;
}

function resolveLabFields(config: LetterheadConfig, branding?: Record<string, any>): LabDataFields {
  return {
    labNameEnglish:
      config?.nameConfig?.english ||
      branding?.name ||
      branding?.labName ||
      "Laboratory Name",
    labNameUrdu:
      config?.nameConfig?.urdu ||
      branding?.nameUrdu ||
      "لیبارٹری کا نام",
    tagline: config?.tagline || branding?.tagline || "Excellence in Diagnostics",
    address: config?.address || branding?.address || "123 Medical Center, Healthcare City",
    contact: config?.contact || branding?.contact || "+92 300 1234567",
    email: config?.email || branding?.email || "info@lab.com",
    footerNote:
      config?.footer?.note ||
      branding?.footerNote ||
      "Thank you for choosing our services",
  };
}

function findLogoSlotUrl(config: LetterheadConfig, type: "primary" | "affiliated" | "ngo") {
  return (
    config.logoSlots?.find((slot) => slot.type === type && slot.url)?.url || ""
  );
}

function resolveLogoUrls(config: LetterheadConfig, branding?: Record<string, any>): LogoUrls {
  return {
    primary:
      branding?.logoUrl ||
      findLogoSlotUrl(config, "primary") ||
      "",
    affiliated:
      branding?.affiliationLogoUrl ||
      branding?.affiliatedLogoUrl ||
      findLogoSlotUrl(config, "affiliated") ||
      "",
    ngo:
      branding?.ngoLogoUrl ||
      findLogoSlotUrl(config, "ngo") ||
      "",
  };
}

function resolveFieldContent(element: ReportDesignerElement, labFields: LabDataFields) {
  switch (element.fieldPreset) {
    case "labNameEnglish":
      return labFields.labNameEnglish;
    case "labNameUrdu":
      return labFields.labNameUrdu;
    case "tagline":
      return labFields.tagline;
    case "address":
      return labFields.address;
    case "contact":
      return labFields.contact;
    case "email":
      return labFields.email;
    case "footerNote":
      return labFields.footerNote;
    case "pageNumber":
      return "Page 1 of 1";
    default:
      return element.content || "";
  }
}

function getLogoUrl(
  choice: ReportDesignerLogoChoice | undefined,
  element: ReportDesignerElement,
  logoUrls: LogoUrls
) {
  if (choice === "custom") return element.customLogoUrl || "";
  if (choice === "affiliated") return logoUrls.affiliated;
  if (choice === "ngo") return logoUrls.ngo;
  return logoUrls.primary;
}

function getElementRegion(element: ReportDesignerElement): ReportDesignerRegion {
  return element.region ?? (element.type === "footer" ? "footer" : "header");
}

function estimateTextLines(text: string, fontSize: number, availableWidthPx: number, isUrdu: boolean) {
  const normalized = normalizeText(text);
  if (!normalized) return 1;

  if (isUrdu) {
    const decision = decideUrduRenderForPDF(
      normalized,
      pxToPt(fontSize),
      pxToPt(Math.max(availableWidthPx, fontSize * 4)),
      pxToPt(Math.max(8, fontSize - 4))
    );
    return Math.max(1, decision.lines.length || 1);
  }

  const approxCharsPerLine = Math.max(8, Math.floor(availableWidthPx / Math.max(fontSize * 0.62, 6)));
  return Math.max(1, Math.ceil(normalized.length / approxCharsPerLine));
}

function estimateElementHeightPx(
  element: ReportDesignerElement,
  labFields: LabDataFields,
  availableWidthPx: number
): number {
  const paddingY = (element.padding ?? 0) * 2;
  const borderY = (element.borderWidth ?? 0) * 2;

  switch (element.type) {
    case "text":
    case "urdu-text": {
      const content = resolveFieldContent(element, labFields);
      const lineCount = estimateTextLines(content, element.fontSize || 14, availableWidthPx, element.isUrdu || element.type === "urdu-text");
      const lineHeight = (element.fontSize || 14) * ((element.isUrdu || element.type === "urdu-text") ? 1.7 : 1.35);
      return lineCount * lineHeight + paddingY + borderY + 4;
    }
    case "logo":
      return Math.max(element.height || 0, element.width || 0, 48) + paddingY + borderY;
    case "divider":
      return Math.max(element.dividerHeight || 1, 1) + Math.max(element.marginTop || 0, 0) + Math.max(element.marginBottom || 0, 0) + 2;
    case "box": {
      const children = Array.isArray(element.children)
        ? (element.children as ReportDesignerElement[]).filter((child): child is ReportDesignerElement => !Array.isArray(child))
        : [];
      const childHeight = children.length
        ? children.reduce((sum, child) => sum + estimateElementHeightPx(child, labFields, Math.max(availableWidthPx - (element.padding ?? 0) * 2, 80)), 0)
        : 32;
      return childHeight + paddingY + borderY + 8;
    }
    case "row":
      return estimateRowLayout(element, availableWidthPx, labFields).totalHeightPx;
    case "footer":
      switch (element.footerType) {
        case "threeColumn":
          return 28 + (element.fontSize || 11) * 1.4;
        case "withLogo":
          return Math.max(52, (element.fontSize || 11) * 2.2);
        case "legal":
          return 40 + (element.fontSize || 11) * 2;
        case "simple":
        default:
          return 22 + (element.fontSize || 11) * 1.5;
      }
    default:
      return 24;
  }
}

function parseTrackValue(track: string | undefined) {
  const normalized = (track || "").trim().toLowerCase();
  if (!normalized || normalized === "auto") return { kind: "auto" as const, value: 0 };
  if (normalized.endsWith("fr")) return { kind: "fr" as const, value: Number.parseFloat(normalized) || 1 };
  if (normalized.endsWith("%")) return { kind: "percent" as const, value: Number.parseFloat(normalized) || 0 };
  const numeric = Number.parseFloat(normalized);
  return Number.isFinite(numeric) ? { kind: "px" as const, value: numeric } : { kind: "auto" as const, value: 0 };
}

function computeColumnWidthsPx(columnWidths: string[] | undefined, columns: number, availableWidthPx: number) {
  const widths = Array.from({ length: columns }, (_, index) => parseTrackValue(columnWidths?.[index] || "1fr"));
  const result = new Array(columns).fill(0);

  let used = 0;
  let totalFr = 0;

  widths.forEach((track, index) => {
    if (track.kind === "px") {
      result[index] = track.value;
      used += result[index];
    } else if (track.kind === "percent") {
      result[index] = availableWidthPx * (track.value / 100);
      used += result[index];
    } else if (track.kind === "fr") {
      totalFr += Math.max(track.value, 0);
    } else {
      totalFr += 1;
    }
  });

  const remaining = Math.max(availableWidthPx - used, 0);
  widths.forEach((track, index) => {
    if (track.kind === "px" || track.kind === "percent") return;
    const weight = track.kind === "fr" ? Math.max(track.value, 0) : 1;
    result[index] = totalFr > 0 ? (remaining * weight) / totalFr : remaining / columns;
  });

  return result;
}

function estimateRowLayout(element: ReportDesignerElement, availableWidthPx: number, labFields: LabDataFields) {
  const rows = Math.max(element.rows || 1, 1);
  const columns = Math.max(element.columns || 1, 1);
  const rowChildren = (element.children || []) as ReportDesignerElement[][];
  const rowGap = element.rowGap ?? 2;
  const columnGap = element.columnGap ?? element.gap ?? 4;
  const columnWidthsPx = computeColumnWidthsPx(
    element.columnWidths,
    columns,
    Math.max(availableWidthPx - columnGap * (columns - 1), 80)
  );
  const rowHeightsPx = Array.from({ length: rows }, (_, rowIndex) => {
    const manualTrack = parseTrackValue(element.rowHeights?.[rowIndex]);
    if (manualTrack.kind === "px") return Math.max(manualTrack.value, 16);

    let maxHeight = 24;
    for (let columnIndex = 0; columnIndex < columns; columnIndex += 1) {
      const cellIndex = rowIndex * columns + columnIndex;
      const cellElements = rowChildren[cellIndex] || [];
      const cellWidthPx = columnWidthsPx[columnIndex] || availableWidthPx / columns;
      const cellHeight = cellElements.length
        ? cellElements.reduce((sum, child) => sum + estimateElementHeightPx(child, labFields, Math.max(cellWidthPx - 4, 40)), 0)
        : 24;
      maxHeight = Math.max(maxHeight, cellHeight);
    }

    if (manualTrack.kind === "fr") {
      return Math.max(maxHeight, maxHeight * manualTrack.value);
    }

    return maxHeight;
  });

  const totalHeightPx =
    rowHeightsPx.reduce((sum, value) => sum + value, 0) + rowGap * (rows - 1);

  return {
    rows,
    columns,
    rowChildren,
    rowGap,
    columnGap,
    columnWidthsPx,
    rowHeightsPx,
    totalHeightPx,
  };
}

function getContainerStyle(element: ReportDesignerElement) {
  const borderWidthPt = pxToPt(element.borderWidth);
  const borderRadiusPt = pxToPt(element.borderRadius);
  return compactStyle({
    // Only include non-zero margins
    marginTop: pxToPt(element.marginTop) || undefined,
    marginBottom: pxToPt(element.marginBottom) || undefined,
    marginLeft: pxToPt(element.marginLeft) || undefined,
    marginRight: pxToPt(element.marginRight) || undefined,
    backgroundColor: element.fillColor || element.backgroundColor || undefined,
    // Only include non-zero padding
    padding: pxToPt(element.padding) || undefined,
    // react-pdf throws on borderRadius: 0 — only include when positive
    borderRadius: borderRadiusPt > 0 ? borderRadiusPt : undefined,
    // Only include border props when border is actually drawn
    borderWidth: borderWidthPt > 0 ? borderWidthPt : undefined,
    borderColor: borderWidthPt > 0 ? (element.borderColor || "#000000") : undefined,
    borderStyle: borderWidthPt > 0 ? (element.borderStyle || "solid") : undefined,
  });
}

function renderTextElement(element: ReportDesignerElement, context: RenderContext) {
  const displayContent = resolveFieldContent(element, context.labFields);
  const fontSizePt = pxToPt(element.fontSize || 14);
  const widthBudgetPx =
    context.availableWidthPx -
    (element.marginLeft || 0) -
    (element.marginRight || 0) -
    (element.padding || 0) * 2 -
    (element.borderWidth || 0) * 2;

  const isUrduEl = element.isUrdu || element.type === "urdu-text";
  const textStyle = compactStyle({
    fontSize: fontSizePt,
    color: element.color,
    fontWeight: element.fontWeight >= 700 ? "bold" : "normal",
    fontStyle: element.fontStyle || "normal",
    textDecoration: element.textDecoration === "none" ? undefined : element.textDecoration,
    // Urdu is always right-aligned regardless of element.alignment setting
    textAlign: isUrduEl ? "right" : element.alignment,
    // react-pdf lineHeight is a UNITLESS multiplier — not pixels.
    // Old code: fontSizePt * 1.7 (e.g. 13.5 * 1.7 = 22.95 → 22× line height) ← WRONG
    lineHeight: isUrduEl ? 1.7 : 1.35,
    fontFamily: isUrduEl ? PDF_FONTS.urduPrimary : PDF_FONTS.english,
  });

  if (element.fieldPreset === "pageNumber") {
    return (
      <View key={element.id} style={getContainerStyle(element)}>
        <Text
          style={textStyle}
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          fixed
        />
      </View>
    );
  }

  if (element.isUrdu || element.type === "urdu-text") {
    const decision = decideUrduRenderForPDF(
      displayContent,
      fontSizePt,
      pxToPt(Math.max(widthBudgetPx, 80)),
      Math.max(pxToPt(8), fontSizePt - 4)
    );

    return (
      <View key={element.id} style={getContainerStyle(element)}>
        {decision.lines.map((line, index) => {
          // Skip empty lines — react-pdf rejects bare "" outside <Text>
          const safeText = safePdfText(stabilizeUrduLineForRender(line));
          if (safeText === null) return null;
          // Wrap each line in width:"100%" View so Yoga does not shrink the
          // container to intrinsic advance width, which clips RTL glyph ink
          // at the left edge.  NO direction:"rtl" — see LetterheadPDFRenderer
          // for the full explanation of this react-pdf quirk.
          return (
            <View key={`${element.id}-wrap-${index}`} style={{ width: "100%" }}>
              <Text
                style={compactStyle({
                  ...textStyle,
                  width: "100%",
                  fontSize: decision.fontSize,
                  textAlign: "right",
                })}
              >
                {safeText}
              </Text>
            </View>
          );
        })}
      </View>
    );
  }

  // safePdfText guards against empty/undefined content reaching the PDF engine
  const safeContent = safePdfText(displayContent) ?? "New Text";
  return (
    <View key={element.id} style={getContainerStyle(element)}>
      <Text style={textStyle}>{safeContent}</Text>
    </View>
  );
}

function renderLogoElement(element: ReportDesignerElement, context: RenderContext) {
  const logoUrl = getLogoUrl(element.logoChoice, element, context.logoUrls);
  const widthPt = pxToPt(element.width || 64);
  const heightPt = pxToPt(element.height || 64);
  const justifyContent =
    element.alignment === "center"
      ? "center"
      : element.alignment === "right"
        ? "flex-end"
        : "flex-start";

  return (
    <View
      key={element.id}
      style={{
        ...getContainerStyle(element),
        width: "100%",
        flexDirection: "row",
        justifyContent,
      }}
    >
      {logoUrl ? (
        <Image
          src={logoUrl}
          style={{
            width: widthPt,
            height: heightPt,
            objectFit: "contain",
          }}
        />
      ) : (
        <View
          style={{
            width: widthPt,
            height: heightPt,
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: "#cbd5e1",
            borderRadius: 6,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 8, color: "#94a3b8" }}>Logo</Text>
        </View>
      )}
    </View>
  );
}

function renderDividerElement(element: ReportDesignerElement) {
  return (
    <View key={element.id} style={getContainerStyle(element)}>
      <View
        style={{
          borderTopWidth: pxToPt(element.dividerHeight || 1),
          borderTopColor: element.dividerColor || "#cbd5e1",
          borderTopStyle: element.dividerStyle || "solid",
        }}
      />
    </View>
  );
}

function renderBoxElement(element: ReportDesignerElement, context: RenderContext) {
  const boxChildren = Array.isArray(element.children)
    ? (element.children as ReportDesignerElement[]).filter((child): child is ReportDesignerElement => !Array.isArray(child))
    : [];
  const childWidthPx =
    context.availableWidthPx -
    (element.marginLeft || 0) -
    (element.marginRight || 0) -
    (element.padding || 0) * 2 -
    (element.borderWidth || 0) * 2;

  return (
    <View key={element.id} style={getContainerStyle(element)}>
      {boxChildren.length > 0 ? (
        boxChildren.map((child) =>
          renderDesignerElement(child, { ...context, availableWidthPx: Math.max(childWidthPx, 80) })
        )
      ) : (
        <Text style={{ fontSize: 8, color: "#94a3b8", textAlign: "center" }}>
          Empty box
        </Text>
      )}
    </View>
  );
}

function renderFooterElement(element: ReportDesignerElement, context: RenderContext) {
  const footerType: ReportDesignerFooterType = element.footerType || "simple";
  const fontSizePt = pxToPt(element.fontSize || 11);
  const footerText = element.footerText || context.labFields.footerNote;
  const baseTextStyle = {
    fontSize: fontSizePt,
    color: element.color || "#6b7280",
    fontFamily: PDF_FONTS.english,
  } as const;

  if (footerType === "threeColumn") {
    return (
      <View
        key={element.id}
        style={{
          ...getContainerStyle(element),
          borderTopWidth: 0.75,
          borderTopColor: "#e5e7eb",
          paddingTop: pxToPt(6),
          flexDirection: "row",
        }}
      >
        <Text style={{ ...baseTextStyle, flex: 1, textAlign: "left" }}>{safePdfText(context.labFields.address) ?? ""}</Text>
        <Text style={{ ...baseTextStyle, flex: 1, textAlign: "center" }}>{safePdfText(context.labFields.contact) ?? ""}</Text>
        <Text style={{ ...baseTextStyle, flex: 1, textAlign: "right" }}>{safePdfText(context.labFields.email) ?? ""}</Text>
      </View>
    );
  }

  if (footerType === "withLogo") {
    const logoUrl = context.logoUrls.primary;
    return (
      <View
        key={element.id}
        style={{
          ...getContainerStyle(element),
          borderTopWidth: 0.75,
          borderTopColor: "#e5e7eb",
          paddingTop: pxToPt(6),
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <View style={{ width: pxToPt(48), alignItems: "flex-start" }}>
          {logoUrl ? (
            <Image src={logoUrl} style={{ width: pxToPt(40), height: pxToPt(40), objectFit: "contain" }} />
          ) : null}
        </View>
        <Text style={{ ...baseTextStyle, flex: 1, textAlign: "center" }}>{safePdfText(footerText) ?? ""}</Text>
        <View style={{ width: pxToPt(48), alignItems: "flex-end" }}>
          {element.showPageNumber ? (
            <Text
              style={{ ...baseTextStyle, fontSize: pxToPt(10) }}
              render={({ pageNumber, totalPages }) => `P.${pageNumber}/${totalPages}`}
              fixed
            />
          ) : null}
        </View>
      </View>
    );
  }

  if (footerType === "legal") {
    return (
      <View
        key={element.id}
        style={{
          ...getContainerStyle(element),
          borderTopWidth: 0.75,
          borderTopColor: "#e5e7eb",
          paddingTop: pxToPt(6),
        }}
      >
        <Text style={{ ...baseTextStyle, textAlign: "center", marginBottom: pxToPt(4) }}>
          {safePdfText(footerText) ?? "This report is not valid for medico-legal purposes."}
        </Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ ...baseTextStyle, fontSize: Math.max(pxToPt(9), fontSizePt - 1), opacity: 0.75 }}>
            Generated: {new Date().toLocaleDateString()}
          </Text>
          {element.showPageNumber ? (
            <Text
              style={{ ...baseTextStyle, fontSize: Math.max(pxToPt(9), fontSizePt - 1), opacity: 0.75 }}
              render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
              fixed
            />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View
      key={element.id}
      style={{
        ...getContainerStyle(element),
        borderTopWidth: 0.75,
        borderTopColor: "#e5e7eb",
        paddingTop: pxToPt(6),
        flexDirection: "row",
        justifyContent: "center",
      }}
    >
      <Text style={{ ...baseTextStyle, textAlign: "center" }}>{safePdfText(footerText) ?? ""}</Text>
      {element.showPageNumber ? (
        <Text
          style={{ ...baseTextStyle, textAlign: "center", marginLeft: pxToPt(12) }}
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          fixed
        />
      ) : null}
    </View>
  );
}

function renderRowElement(element: ReportDesignerElement, context: RenderContext) {
  const layout = estimateRowLayout(element, context.availableWidthPx, context.labFields);
  const coveredCells = new Set<number>();
  const xOffsets: number[] = [];
  const yOffsets: number[] = [];

  let runningX = 0;
  layout.columnWidthsPx.forEach((width, index) => {
    xOffsets[index] = runningX;
    runningX += width + (index < layout.columns - 1 ? layout.columnGap : 0);
  });

  let runningY = 0;
  layout.rowHeightsPx.forEach((height, index) => {
    yOffsets[index] = runningY;
    runningY += height + (index < layout.rows - 1 ? layout.rowGap : 0);
  });

  layout.rowChildren.forEach((cellElements, sourceIdx) => {
    const primaryCellElement = cellElements?.[0];
    if (primaryCellElement?.type !== "logo") return;
    const spanRows = Math.max(1, primaryCellElement.logoRowSpan || 1);
    const spanCols = Math.max(1, primaryCellElement.logoColSpan || 1);
    const startRow = Math.floor(sourceIdx / layout.columns);
    const startCol = sourceIdx % layout.columns;

    for (let row = startRow; row < Math.min(layout.rows, startRow + spanRows); row += 1) {
      for (let col = startCol; col < Math.min(layout.columns, startCol + spanCols); col += 1) {
        const idx = row * layout.columns + col;
        if (idx !== sourceIdx) coveredCells.add(idx);
      }
    }
  });

  return (
    <View
      key={element.id}
      style={{
        ...getContainerStyle(element),
        position: "relative",
        minHeight: pxToPt(layout.totalHeightPx),
      }}
    >
      {Array.from({ length: layout.rows * layout.columns }).map((_, cellIdx) => {
        if (coveredCells.has(cellIdx)) return null;

        const rowIdx = Math.floor(cellIdx / layout.columns);
        const columnIdx = cellIdx % layout.columns;
        const cellElements = layout.rowChildren[cellIdx] || [];
        const primaryCellElement = cellElements[0];
        const spanRows = primaryCellElement?.type === "logo" ? Math.max(1, primaryCellElement.logoRowSpan || 1) : 1;
        const spanCols = primaryCellElement?.type === "logo" ? Math.max(1, primaryCellElement.logoColSpan || 1) : 1;
        const widthPx =
          layout.columnWidthsPx
            .slice(columnIdx, columnIdx + spanCols)
            .reduce((sum, value) => sum + value, 0) +
          layout.columnGap * (Math.min(spanCols, layout.columns - columnIdx) - 1);
        const heightPx =
          layout.rowHeightsPx
            .slice(rowIdx, rowIdx + spanRows)
            .reduce((sum, value) => sum + value, 0) +
          layout.rowGap * (Math.min(spanRows, layout.rows - rowIdx) - 1);

        return (
          <View
            key={`${element.id}-cell-${cellIdx}`}
            style={{
              position: "absolute",
              left: pxToPt(xOffsets[columnIdx] || 0),
              top: pxToPt(yOffsets[rowIdx] || 0),
              width: pxToPt(widthPx),
              minHeight: pxToPt(heightPx),
              padding: pxToPt(primaryCellElement?.type === "logo" ? 0 : 2),
            }}
          >
            {cellElements.length > 0 ? (
              cellElements.map((child) =>
                renderDesignerElement(child, {
                  ...context,
                  availableWidthPx: Math.max(widthPx - 4, 40),
                })
              )
            ) : (
              <Text style={{ fontSize: 7, color: "#94a3b8", textAlign: "center" }}>
                R{rowIdx + 1} C{columnIdx + 1}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

function renderDesignerElement(element: ReportDesignerElement, context: RenderContext): React.ReactNode {
  switch (element.type) {
    case "text":
    case "urdu-text":
      return renderTextElement(element, context);
    case "logo":
      return renderLogoElement(element, context);
    case "divider":
      return renderDividerElement(element);
    case "box":
      return renderBoxElement(element, context);
    case "row":
      return renderRowElement(element, context);
    case "footer":
      return renderFooterElement(element, context);
    default:
      return null;
  }
}

function getReportDesignerElements(config: LetterheadConfig) {
  return Array.isArray(config.reportDesigner?.bodyElements)
    ? (config.reportDesigner.bodyElements as ReportDesignerElement[])
    : [];
}

function getHeaderElements(config: LetterheadConfig) {
  return getReportDesignerElements(config).filter((element) => getElementRegion(element) === "header");
}

function getFooterElements(config: LetterheadConfig) {
  return getReportDesignerElements(config).filter((element) => getElementRegion(element) === "footer");
}

export function hasEnhancedReportDesignerTemplate(config: LetterheadConfig) {
  const elements = getReportDesignerElements(config);
  return !!config.reportDesigner?.enabled && (
    elements.length > 0 ||
    !!config.reportDesigner?.watermark?.enabled
  );
}

export function getReportDesignerTemplateMetrics(
  config: LetterheadConfig,
  branding?: Record<string, any>,
  pageWidthPt = DEFAULT_PAGE_WIDTH_PT
): TemplateMetrics {
  if (!hasEnhancedReportDesignerTemplate(config)) {
    return { enabled: false, headerHeightPt: 0, footerHeightPt: 0 };
  }

  const headerElements = getHeaderElements(config);
  const footerElements = getFooterElements(config);
  const labFields = resolveLabFields(config, branding);
  const pageMargins = config.reportDesigner?.pageMargins || {
    top: 40,
    right: 32,
    bottom: 40,
    left: 32,
  };
  const pageWidthPx = config.reportDesigner?.pageWidth || FALLBACK_PAGE_WIDTH_PX;
  const availableWidthPx =
    pageWidthPx - (pageMargins.left || 0) - (pageMargins.right || 0);
  const pageWidthRatio = pageWidthPt / pageWidthPx;
  const headerHeightPx =
    headerElements.reduce(
      (sum, element) => sum + estimateElementHeightPx(element, labFields, availableWidthPx),
      0
    ) + (pageMargins.top || 0);
  const footerHeightPx =
    footerElements.reduce(
      (sum, element) => sum + estimateElementHeightPx(element, labFields, availableWidthPx),
      0
    ) + (footerElements.length > 0 ? (pageMargins.bottom || 0) + (config.reportDesigner?.footerOffsetY ?? 0) : 0);

  return {
    enabled: true,
    headerHeightPt: headerHeightPx * pageWidthRatio,
    footerHeightPt: footerHeightPx * pageWidthRatio,
  };
}

export const ReportDesignerPDFRenderer = ({
  config,
  branding,
  pageWidthPt = DEFAULT_PAGE_WIDTH_PT,
  pageHeightPt = DEFAULT_PAGE_HEIGHT_PT,
}: {
  config: LetterheadConfig;
  branding?: Record<string, any>;
  pageWidthPt?: number;
  pageHeightPt?: number;
}) => {
  if (!hasEnhancedReportDesignerTemplate(config)) {
    return null;
  }

  const labFields = resolveLabFields(config, branding);
  const logoUrls = resolveLogoUrls(config, branding);
  const headerElements = getHeaderElements(config);
  const footerElements = getFooterElements(config);
  const pageMargins = config.reportDesigner?.pageMargins || {
    top: 40,
    right: 32,
    bottom: 40,
    left: 32,
  };
  const pageWidthPx = config.reportDesigner?.pageWidth || FALLBACK_PAGE_WIDTH_PX;
  const availableWidthPx =
    pageWidthPx - (pageMargins.left || 0) - (pageMargins.right || 0);
  const borderColor = config.reportDesigner?.borderColor || "#e5e7eb";
  const footerOffsetY = config.reportDesigner?.footerOffsetY ?? 0;
  const watermarkConfig = config.reportDesigner?.watermark;
  const watermarkLogoUrl = watermarkConfig?.enabled
    ? getLogoUrl(watermarkConfig.logoChoice, { customLogoUrl: "" } as ReportDesignerElement, logoUrls)
    : "";

  const context: RenderContext = {
    config,
    branding,
    labFields,
    logoUrls,
    availableWidthPx,
  };
  const nodes: React.ReactNode[] = [];

  if (config.reportDesigner?.showPageBorder) {
    nodes.push(
      <View
        key="report-designer-border"
        fixed
        style={compactStyle({
          position: "absolute",
          top: pxToPt(6),
          left: pxToPt(6),
          width: pageWidthPt - pxToPt(12),
          height: pageHeightPt - pxToPt(12),
          borderWidth: pxToPt(config.reportDesigner?.borderWidth || 1),
          borderColor,
          borderStyle: "solid",
        })}
      />
    );
  }

  if (headerElements.length > 0) {
    nodes.push(
      <View
        key="report-designer-header"
        fixed
        style={compactStyle({
          position: "absolute",
          top: 0,
          left: 0,
          width: pageWidthPt,
          paddingTop: pxToPt(pageMargins.top),
          paddingLeft: pxToPt(pageMargins.left),
          paddingRight: pxToPt(pageMargins.right),
        })}
      >
        {headerElements.map((element) => renderDesignerElement(element, context))}
      </View>
    );
  }

  if (watermarkConfig?.enabled && watermarkLogoUrl) {
    nodes.push(
      <View
        key="report-designer-watermark"
        fixed
        style={compactStyle({
          position: "absolute",
          top: pageHeightPt * 0.39,
          left: pageWidthPt * 0.34,
          opacity: watermarkConfig.opacity ?? 0.12,
        })}
      >
        <Image
          src={watermarkLogoUrl}
          style={compactStyle({
            width: pxToPt(watermarkConfig.size ?? 220),
            maxHeight: pageHeightPt * 0.2,
            objectFit: "contain",
          })}
        />
      </View>
    );
  }

  if (footerElements.length > 0) {
    nodes.push(
      <View
        key="report-designer-footer"
        fixed
        style={compactStyle({
          position: "absolute",
          left: 0,
          bottom: 0,
          width: pageWidthPt,
          paddingBottom: pxToPt((pageMargins.bottom || 0) + footerOffsetY),
          paddingLeft: pxToPt(pageMargins.left),
          paddingRight: pxToPt(pageMargins.right),
        })}
      >
        {footerElements.map((element) => renderDesignerElement(element, context))}
      </View>
    );
  }

  return nodes;
};
