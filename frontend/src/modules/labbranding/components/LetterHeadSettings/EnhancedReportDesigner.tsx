// ============================================================
// EnhancedReportDesigner.tsx
// FIXED: Exact A4 preview, adjustable header/footer without page stretch,
// right-side vertical watermark controls, selected element properties
// ============================================================

import React, { useEffect, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  Download,
  Trash2,
  Type,
  Minus,
  Layout,
  Edit3,
  ArrowUp,
  ArrowDown,
  Square,
  Image as ImageIcon,
  Languages,
  Plus,
  Columns,
  Undo2,
  Settings2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import type { AvailableLogo } from "./LetterHeadSettings";
import {
  type LetterheadConfig,
  type ReportDesignerLogoChoice,
  type ReportDesignerRegion,
} from "../../utils/Letterheadconfig";

// ============================================================
// TYPES
// ============================================================

export interface ReportElement {
  id: string;
  type: "text" | "logo" | "divider" | "row" | "box" | "urdu-text" | "footer";
  region?: ReportDesignerRegion;
  content: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: "normal" | "italic";
  textDecoration: "none" | "underline" | "line-through";
  color: string;
  alignment: "left" | "center" | "right";
  isUrdu: boolean;
  marginTop: number;
  marginBottom: number;
  marginLeft: number;
  marginRight: number;
  fieldPreset?:
    | "custom"
    | "labNameEnglish"
    | "labNameUrdu"
    | "tagline"
    | "address"
    | "contact"
    | "email"
    | "footerNote"
    | "pageNumber";
  logoChoice?: "primary" | "affiliated" | "ngo" | "custom";
  customLogoUrl?: string;
  logoSize?: "xs" | "sm" | "md" | "lg" | "xl";
  logoRowSpan?: number;
  logoColSpan?: number;
  width?: number;
  height?: number;
  position?: { x: number; y: number };
  children?: ReportElement[] | ReportElement[][];
  gap?: number;
  rowGap?: number;
  columnGap?: number;
  rows?: number;
  columns?: number;
  rowHeights?: string[];
  columnWidths?: string[];
  dividerHeight?: number;
  dividerColor?: string;
  dividerStyle?: "solid" | "dashed" | "dotted";
  backgroundColor?: string;
  padding?: number;
  borderWidth?: number;
  borderColor?: string;
  borderRadius?: number;
  borderStyle?: "solid" | "dashed" | "dotted";
  fillColor?: string;
  footerType?: "simple" | "threeColumn" | "withLogo" | "legal";
  showPageNumber?: boolean;
  footerText?: string;
}

interface LabDataFields {
  labNameEnglish: string;
  labNameUrdu: string;
  tagline: string;
  address: string;
  contact: string;
  email: string;
  footerNote: string;
}

interface DesignerWatermarkConfig {
  enabled: boolean;
  opacity: number;
  logoChoice: ReportDesignerLogoChoice;
  size: number;
}

export interface EnhancedReportDesignerProps {
  letterheadConfig: Record<string, any>;
  availableLogos?: AvailableLogo[];
  onConfigChange?: (config: LetterheadConfig) => void;
}

// ============================================================
// CONSTANTS
// ============================================================

const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
const PREVIEW_SCALE = 1;
const REGION_GAP = 16;
const MIN_BODY_HEIGHT = 180;

const DEFAULT_HEADER_REGION_HEIGHT = 160;
const DEFAULT_FOOTER_REGION_HEIGHT = 170;

const PAGE_MARGINS = {
  top: 32,
  right: 32,
  bottom: 32,
  left: 32,
};

const REGION_CARD_STYLES: React.CSSProperties = {
  borderRadius: 12,
  border: "1px dashed #93c5fd",
  background: "rgba(239, 246, 255, 0.45)",
  padding: 12,
  boxSizing: "border-box",
};

const BODY_REGION_STYLES: React.CSSProperties = {
  borderRadius: 16,
  border: "2px dashed #cbd5e1",
  background: "linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)",
  position: "relative",
  overflow: "hidden",
};

const urduStyle: React.CSSProperties = {
  fontFamily: "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif",
  direction: "rtl",
  textAlign: "right",
};

const LOGO_SIZE_MAP: Record<string, number> = {
  xs: 32,
  sm: 48,
  md: 64,
  lg: 80,
  xl: 96,
};

const generateId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

const MAX_UNDO_STEPS = 40;

const cloneElements = (elements: ReportElement[]): ReportElement[] =>
  JSON.parse(JSON.stringify(elements));

// ============================================================
// SANITIZATION
// Normalises every ReportElement so the PDF renderer never
// receives `undefined` for numeric style fields or bare empty
// strings as direct <View> children.
// ============================================================

function sanitizeElement(el: ReportElement): ReportElement {
  const sanitized: ReportElement = {
    ...el,
    // Required string/primitive fields
    content: el.content ?? "",
    fontSize: typeof el.fontSize === "number" ? el.fontSize : 14,
    fontWeight: typeof el.fontWeight === "number" ? el.fontWeight : 400,
    fontStyle: el.fontStyle ?? "normal",
    textDecoration: el.textDecoration ?? "none",
    color: el.color ?? "#000000",
    alignment: el.alignment ?? "left",
    isUrdu: el.isUrdu ?? false,
    marginTop: typeof el.marginTop === "number" ? el.marginTop : 0,
    marginBottom: typeof el.marginBottom === "number" ? el.marginBottom : 0,
    marginLeft: typeof el.marginLeft === "number" ? el.marginLeft : 0,
    marginRight: typeof el.marginRight === "number" ? el.marginRight : 0,
    // Optional numeric style fields — keep as `undefined` when absent or zero
    // so react-pdf never receives `borderRadius: 0` or `borderWidth: 0`
    borderRadius:
      typeof el.borderRadius === "number" && el.borderRadius > 0
        ? el.borderRadius
        : undefined,
    borderWidth:
      typeof el.borderWidth === "number" && el.borderWidth > 0
        ? el.borderWidth
        : undefined,
    padding:
      typeof el.padding === "number" && el.padding > 0 ? el.padding : undefined,
    dividerHeight:
      typeof el.dividerHeight === "number" && el.dividerHeight > 0
        ? el.dividerHeight
        : undefined,
    gap: typeof el.gap === "number" ? el.gap : undefined,
    rowGap: typeof el.rowGap === "number" ? el.rowGap : undefined,
    columnGap: typeof el.columnGap === "number" ? el.columnGap : undefined,
    // Optional string fields — strip empty strings to undefined
    backgroundColor: el.backgroundColor || undefined,
    borderColor: el.borderColor || undefined,
    fillColor: el.fillColor || undefined,
    dividerColor: el.dividerColor || undefined,
    customLogoUrl: el.customLogoUrl || undefined,
    footerText: el.footerText || undefined,
  };

  // Recursively sanitize children arrays
  if (Array.isArray(el.children)) {
    if (el.children.length > 0 && Array.isArray(el.children[0])) {
      // 2-D array: row element (children[row][col])
      sanitized.children = (el.children as ReportElement[][]).map((row) =>
        Array.isArray(row)
          ? row
              .filter((c) => c != null && typeof c === "object" && !Array.isArray(c))
              .map(sanitizeElement)
          : []
      );
    } else {
      // Flat array: box element
      sanitized.children = (el.children as ReportElement[])
        .filter((c) => c != null && typeof c === "object" && !Array.isArray(c))
        .map(sanitizeElement);
    }
  }

  return sanitized;
}

/**
 * Sanitize an array of raw elements coming from JSON (config load / JSON.parse).
 * Filters out any nulls or non-objects that might appear after a corrupted save.
 */
function sanitizeBodyElements(elements: unknown[]): ReportElement[] {
  if (!Array.isArray(elements)) return [];
  return elements
    .filter((el) => el != null && typeof el === "object" && !Array.isArray(el))
    .map((el) => sanitizeElement(el as ReportElement));
}

/**
 * Load raw elements from config: sanitize + assign default region.
 */
function loadElements(raw: unknown): ReportElement[] {
  const arr = Array.isArray(raw) ? raw : [];
  return sanitizeBodyElements(arr).map((element) => ({
    ...element,
    region:
      element.region ?? (element.type === "footer" ? "footer" : "header"),
  }));
}

const getInitialLabFields = (config: Record<string, any>): LabDataFields => ({
  labNameEnglish:
    config?.nameConfig?.english || config?.labName || "Laboratory Name",
  labNameUrdu:
    config?.nameConfig?.urdu || config?.nameUrdu || "لیبارٹری کا نام",
  tagline: config?.tagline || "Excellence in Diagnostics",
  address: config?.address || "123 Medical Center, Healthcare City",
  contact: config?.contact || "+92 300 1234567",
  email: config?.email || "info@lab.com",
  footerNote: config?.footer?.note || "Thank you for choosing our services",
});

const getInitialWatermarkConfig = (
  config: Record<string, any>
): DesignerWatermarkConfig => ({
  enabled: config?.reportDesigner?.watermark?.enabled ?? false,
  opacity: config?.reportDesigner?.watermark?.opacity ?? 0.12,
  logoChoice: config?.reportDesigner?.watermark?.logoChoice ?? "primary",
  size: config?.reportDesigner?.watermark?.size ?? 220,
});

const buildDesignerSnapshot = (
  fields: LabDataFields,
  elements: ReportElement[],
  watermark: DesignerWatermarkConfig,
  footerOffsetY: number,
  headerRegionHeight: number,
  footerRegionHeight: number
) =>
  JSON.stringify({
    fields,
    elements,
    watermark,
    footerOffsetY,
    headerRegionHeight,
    footerRegionHeight,
  });

const FIELD_PRESET_OPTIONS = [
  { value: "custom", label: "Custom Text" },
  { value: "labNameEnglish", label: "Lab Name (English)" },
  { value: "labNameUrdu", label: "Lab Name (Urdu)" },
  { value: "tagline", label: "Tagline" },
  { value: "address", label: "Address" },
  { value: "contact", label: "Contact" },
  { value: "email", label: "Email" },
  { value: "footerNote", label: "Footer Note" },
  { value: "pageNumber", label: "Page Number" },
] as const;

const FOOTER_TYPE_OPTIONS = [
  { value: "simple", label: "Simple", description: "Single line footer text" },
  {
    value: "threeColumn",
    label: "Three Column",
    description: "Address | Contact | Email",
  },
  { value: "withLogo", label: "With Logo", description: "Logo + Footer text" },
  {
    value: "legal",
    label: "Legal",
    description: "Disclaimer + Page number",
  },
] as const;

// ============================================================
// DIALOGS
// ============================================================

interface ColumnConfigDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (
    columns: number,
    columnWidths: string[],
    rows: number,
    rowHeights: string[]
  ) => void;
  initialRows?: number;
  initialColumns?: number;
  initialWidths?: string[];
  initialRowHeights?: string[];
}

const ColumnConfigDialog: React.FC<ColumnConfigDialogProps> = ({
  open,
  onClose,
  onConfirm,
  initialRows = 1,
  initialColumns = 2,
  initialWidths = ["1fr", "1fr"],
  initialRowHeights = ["auto"],
}) => {
  const [rows, setRows] = useState(initialRows);
  const [columns, setColumns] = useState(initialColumns);
  const [columnWidths, setColumnWidths] = useState<string[]>(initialWidths);
  const [rowHeights, setRowHeights] = useState<string[]>(initialRowHeights);
 

const [floatingEditorVisible, setFloatingEditorVisible] = useState(false);
  useEffect(() => {
    if (!open) return;
    setRows(initialRows);
    setColumns(initialColumns);
    setColumnWidths(
      initialWidths.length === initialColumns
        ? initialWidths
        : Array(initialColumns).fill("1fr")
    );
    setRowHeights(
      initialRowHeights.length === initialRows
        ? initialRowHeights
        : Array(initialRows).fill("auto")
    );
  }, [open, initialRows, initialColumns, initialWidths, initialRowHeights]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Configure Row Grid</DialogTitle>
          <DialogDescription>
            Set rows, columns, and grid sizes for this row block.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Columns</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <Button
                  key={num}
                  type="button"
                  size="sm"
                  variant={columns === num ? "default" : "outline"}
                  className="h-8 w-10"
                  onClick={() => {
                    setColumns(num);
                    setColumnWidths((prev) => {
                      const next = Array(num).fill("1fr");
                      for (let i = 0; i < Math.min(num, prev.length); i += 1) {
                        next[i] = prev[i];
                      }
                      return next;
                    });
                  }}
                >
                  {num}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <Label>Rows</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {[1, 2, 3, 4, 5, 6].map((num) => (
                <Button
                  key={num}
                  type="button"
                  size="sm"
                  variant={rows === num ? "default" : "outline"}
                  className="h-8 w-10"
                  onClick={() => {
                    setRows(num);
                    setRowHeights((prev) => {
                      const next = Array(num).fill("auto");
                      for (let i = 0; i < Math.min(num, prev.length); i += 1) {
                        next[i] = prev[i];
                      }
                      return next;
                    });
                  }}
                >
                  {num}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <Label>Column Widths</Label>
            <div
              className="grid gap-2 mt-2"
              style={{
                gridTemplateColumns: `repeat(${Math.min(columns, 3)}, 1fr)`,
              }}
            >
              {Array.from({ length: columns }).map((_, idx) => (
                <div key={idx}>
                  <Label className="text-xs">Column {idx + 1}</Label>
                  <Input
                    value={columnWidths[idx] || "1fr"}
                    onChange={(e) => {
                      const next = [...columnWidths];
                      next[idx] = e.target.value;
                      setColumnWidths(next);
                    }}
                    className="h-8"
                  />
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <Label>Row Heights</Label>
            <div
              className="grid gap-2 mt-2"
              style={{
                gridTemplateColumns: `repeat(${Math.min(rows, 3)}, 1fr)`,
              }}
            >
              {Array.from({ length: rows }).map((_, idx) => (
                <div key={idx}>
                  <Label className="text-xs">Row {idx + 1}</Label>
                  <Input
                    value={rowHeights[idx] || "auto"}
                    onChange={(e) => {
                      const next = [...rowHeights];
                      next[idx] = e.target.value;
                      setRowHeights(next);
                    }}
                    className="h-8"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onConfirm(columns, columnWidths, rows, rowHeights)}>
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface AddToRowDialogProps {
  open: boolean;
  onClose: () => void;
  rowElement: ReportElement;
  onAddElement: (
    rowId: string,
    rowIndex: number,
    columnIndex: number,
    elementType: ReportElement["type"]
  ) => void;
}

const AddToRowDialog: React.FC<AddToRowDialogProps> = ({
  open,
  onClose,
  rowElement,
  onAddElement,
}) => {
  const [selectedRow, setSelectedRow] = useState(0);
  const [selectedColumn, setSelectedColumn] = useState(0);

  const rows = rowElement.rows || 1;
  const columns = rowElement.columns || 2;

  const elementTypes: Array<{
    type: ReportElement["type"];
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { type: "text", label: "English Text", icon: Type },
    { type: "urdu-text", label: "Urdu Text", icon: Languages },
    { type: "logo", label: "Logo", icon: ImageIcon },
    { type: "divider", label: "Divider", icon: Minus },
    { type: "box", label: "Box", icon: Square },
  ];

  useEffect(() => {
    if (!open) return;
    setSelectedRow(0);
    setSelectedColumn(0);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Add Element to Row</DialogTitle>
          <DialogDescription>
            Choose row, column, and element type.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Select Row</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {Array.from({ length: rows }).map((_, idx) => (
                <Button
                  key={idx}
                  type="button"
                  size="sm"
                  variant={selectedRow === idx ? "default" : "outline"}
                  onClick={() => setSelectedRow(idx)}
                >
                  Row {idx + 1}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <Label>Select Column</Label>
            <div className="flex flex-wrap gap-2 mt-2">
              {Array.from({ length: columns }).map((_, idx) => (
                <Button
                  key={idx}
                  type="button"
                  size="sm"
                  variant={selectedColumn === idx ? "default" : "outline"}
                  onClick={() => setSelectedColumn(idx)}
                >
                  Column {idx + 1}
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          <div>
            <Label>Element Type</Label>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {elementTypes.map(({ type, label, icon: Icon }) => (
                <Button
                  key={type}
                  type="button"
                  variant="outline"
                  className="justify-start"
                  onClick={() => {
                    onAddElement(rowElement.id, selectedRow, selectedColumn, type);
                    onClose();
                  }}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ============================================================
// MAIN COMPONENT
// ============================================================

const EnhancedReportDesigner: React.FC<EnhancedReportDesignerProps> = ({
  letterheadConfig,
  availableLogos = [],
  onConfigChange,
}) => {
  const [labFields, setLabFields] = useState<LabDataFields>(() =>
    getInitialLabFields(letterheadConfig)
  );

  const logoUrls = useMemo(
    () => ({
      primary:
        letterheadConfig?.logoUrl ||
        availableLogos.find((l) => l.suggestedType === "primary")?.url ||
        "",
      affiliated:
        letterheadConfig?.affiliationLogoUrl ||
        letterheadConfig?.affiliatedLogoUrl ||
        availableLogos.find((l) => l.suggestedType === "affiliated")?.url ||
        "",
      ngo:
        letterheadConfig?.ngoLogoUrl ||
        availableLogos.find((l) => l.suggestedType === "ngo")?.url ||
        "",
    }),
    [availableLogos, letterheadConfig]
  );

  const [bodyElements, setBodyElements] = useState<ReportElement[]>(() =>
    loadElements(letterheadConfig?.reportDesigner?.bodyElements)
  );

  const [activeRegion, setActiveRegion] =
    useState<ReportDesignerRegion>("header");
  const [watermarkConfig, setWatermarkConfig] =
    useState<DesignerWatermarkConfig>(() =>
      getInitialWatermarkConfig(letterheadConfig)
    );
    const [selectedElementAnchor, setSelectedElementAnchor] = useState<{
  x: number;
  y: number;
  placement?: "right" | "left";
} | null>(null);

const [floatingEditorVisible, setFloatingEditorVisible] = useState(false);
  const [footerOffsetY, setFooterOffsetY] = useState<number>(
    letterheadConfig?.reportDesigner?.footerOffsetY ?? 0
  );
  const [headerRegionHeight, setHeaderRegionHeight] = useState<number>(
    letterheadConfig?.reportDesigner?.headerRegionHeight ??
      DEFAULT_HEADER_REGION_HEIGHT
  );
  const [footerRegionHeight, setFooterRegionHeight] = useState<number>(
    letterheadConfig?.reportDesigner?.footerRegionHeight ??
      DEFAULT_FOOTER_REGION_HEIGHT
  );

  const [undoStack, setUndoStack] = useState<ReportElement[][]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedElementParentId, setSelectedElementParentId] = useState<
    string | null
  >(null);
  const [showFieldManager, setShowFieldManager] = useState(false);
  const [draggedElement, setDraggedElement] = useState<{
    id: string;
    startX: number;
    startY: number;
  } | null>(null);

  const [columnConfigOpen, setColumnConfigOpen] = useState(false);
  const [pendingRowElement, setPendingRowElement] =
    useState<ReportElement | null>(null);
  const [addToRowOpen, setAddToRowOpen] = useState(false);
  const [selectedRowForAdd, setSelectedRowForAdd] =
    useState<ReportElement | null>(null);
  const [activeTab, setActiveTab] = useState<"header" | "footer">("header");

  const previewRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastSyncedSnapshotRef = useRef<string>("");

  useEffect(() => {
    const nextLabFields = getInitialLabFields(letterheadConfig);
    const nextBodyElements = loadElements(
      letterheadConfig?.reportDesigner?.bodyElements
    );
    const nextWatermark = getInitialWatermarkConfig(letterheadConfig);
    const nextFooterOffset =
      letterheadConfig?.reportDesigner?.footerOffsetY ?? 0;
    const nextHeaderHeight =
      letterheadConfig?.reportDesigner?.headerRegionHeight ??
      DEFAULT_HEADER_REGION_HEIGHT;
    const nextFooterHeight =
      letterheadConfig?.reportDesigner?.footerRegionHeight ??
      DEFAULT_FOOTER_REGION_HEIGHT;

    const nextSnapshot = buildDesignerSnapshot(
      nextLabFields,
      nextBodyElements,
      nextWatermark,
      nextFooterOffset,
      nextHeaderHeight,
      nextFooterHeight
    );

    if (nextSnapshot === lastSyncedSnapshotRef.current) return;

    lastSyncedSnapshotRef.current = nextSnapshot;
    setLabFields(nextLabFields);
    setBodyElements(nextBodyElements);
    setWatermarkConfig(nextWatermark);
    setFooterOffsetY(nextFooterOffset);
    setHeaderRegionHeight(nextHeaderHeight);
    setFooterRegionHeight(nextFooterHeight);
    setUndoStack([]);
    setSelectedElementId(null);
    setSelectedElementParentId(null);
  }, [letterheadConfig]);

  useEffect(() => {
    if (!onConfigChange) return;

    const nextSnapshot = buildDesignerSnapshot(
      labFields,
      bodyElements,
      watermarkConfig,
      footerOffsetY,
      headerRegionHeight,
      footerRegionHeight
    );

    if (nextSnapshot === lastSyncedSnapshotRef.current) return;

    lastSyncedSnapshotRef.current = nextSnapshot;

    onConfigChange({
      ...letterheadConfig,
      nameConfig: {
        ...(letterheadConfig?.nameConfig ?? {}),
        english: labFields.labNameEnglish,
        urdu: labFields.labNameUrdu,
      },
      tagline: labFields.tagline,
      address: labFields.address,
      contact: labFields.contact,
      email: labFields.email,
      footer: {
        ...(letterheadConfig?.footer ?? {}),
        note: labFields.footerNote,
      },
      reportDesigner: {
        ...(letterheadConfig?.reportDesigner ?? {}),
        enabled: true,
        pageMargins: {
          ...PAGE_MARGINS,
          ...(letterheadConfig?.reportDesigner?.pageMargins ?? {}),
        },
        showPageBorder:
          letterheadConfig?.reportDesigner?.showPageBorder ?? true,
        borderWidth: letterheadConfig?.reportDesigner?.borderWidth ?? 1,
        borderColor:
          letterheadConfig?.reportDesigner?.borderColor ?? "#e5e7eb",
        lineSpacing: letterheadConfig?.reportDesigner?.lineSpacing ?? 1.5,
        pageWidth: letterheadConfig?.reportDesigner?.pageWidth ?? PAGE_WIDTH,
        pageHeight: letterheadConfig?.reportDesigner?.pageHeight ?? PAGE_HEIGHT,
        headerRegionHeight,
        footerRegionHeight,
        footerOffsetY,
        watermark: watermarkConfig,
        bodyElements: sanitizeBodyElements(cloneElements(bodyElements)),
      },
    } as LetterheadConfig);
  }, [
    bodyElements,
    footerOffsetY,
    footerRegionHeight,
    headerRegionHeight,
    labFields,
    letterheadConfig,
    onConfigChange,
    watermarkConfig,
  ]);

  const updateBodyElements = (
    updater: (prev: ReportElement[]) => ReportElement[]
  ) => {
    setBodyElements((prev) => {
      setUndoStack((history) => [
        ...history.slice(-(MAX_UNDO_STEPS - 1)),
        cloneElements(prev),
      ]);
      return updater(prev);
    });
  };

  const undoLastChange = () => {
    let previousState: ReportElement[] | null = null;

    setUndoStack((history) => {
      if (history.length === 0) return history;
      previousState = cloneElements(history[history.length - 1]);
      return history.slice(0, -1);
    });

    if (previousState) {
      setBodyElements(previousState);
      setSelectedElementId(null);
      setSelectedElementParentId(null);
    }
  };

  const findElementAndParent = (
    id: string
  ): { element: ReportElement | null; parent: ReportElement | null } => {
    for (const el of bodyElements) {
      if (el.id === id) {
        return { element: el, parent: null };
      }

      if (el.type === "box" && Array.isArray(el.children)) {
        const directChildren = el.children as ReportElement[];
        for (const child of directChildren) {
          if (child.id === id) return { element: child, parent: el };
        }
      }

      if (el.type === "row" && Array.isArray(el.children)) {
        const rowChildren = el.children as ReportElement[][];
        for (const cell of rowChildren) {
          if (!Array.isArray(cell)) continue;
          for (const child of cell) {
            if (child.id === id) return { element: child, parent: el };
            if (child.type === "box" && Array.isArray(child.children)) {
              for (const nested of child.children as ReportElement[]) {
                if (nested.id === id) {
                  return { element: nested, parent: child };
                }
              }
            }
          }
        }
      }
    }

    return { element: null, parent: null };
  };

  const getFieldContent = (preset?: ReportElement["fieldPreset"]): string => {
    switch (preset) {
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
        return "";
    }
  };

  const getLogoUrl = (
    choice?: ReportElement["logoChoice"] | DesignerWatermarkConfig["logoChoice"],
    customUrl?: string
  ): string => {
    if (choice === "custom") return customUrl || "";
    if (!choice) return "";
    return logoUrls[choice as keyof typeof logoUrls] || "";
  };

  const getElementRegion = (element: ReportElement): ReportDesignerRegion =>
    element.region ?? (element.type === "footer" ? "footer" : "header");

  const headerElements = bodyElements.filter(
    (element) => getElementRegion(element) === "header"
  );
  const footerElements = bodyElements.filter(
    (element) => getElementRegion(element) === "footer"
  );
  const watermarkLogoUrl = getLogoUrl(watermarkConfig.logoChoice);

  // CRITICAL FIX: Calculate available space within fixed A4 page
  const availableContentHeight =
    PAGE_HEIGHT - PAGE_MARGINS.top - PAGE_MARGINS.bottom;
  const totalVerticalGaps = REGION_GAP * 2;

  // Ensure header and footer heights don't exceed available space
  const maxHeaderHeight = Math.max(
    80,
    availableContentHeight - MIN_BODY_HEIGHT - totalVerticalGaps - 80
  );
  const maxFooterHeight = Math.max(
    80,
    availableContentHeight - MIN_BODY_HEIGHT - totalVerticalGaps - 80
  );

  // Clamp heights to valid ranges
  const clampedHeaderHeight = Math.min(
    maxHeaderHeight,
    Math.max(80, headerRegionHeight)
  );
  const clampedFooterHeight = Math.min(
    maxFooterHeight,
    Math.max(80, footerRegionHeight)
  );

  // Calculate body height based on clamped values
  const computedBodyHeight = Math.max(
    MIN_BODY_HEIGHT,
    availableContentHeight - clampedHeaderHeight - clampedFooterHeight - totalVerticalGaps
  );

  const watermarkPreviewLabel =
    watermarkConfig.logoChoice === "primary"
      ? "Primary Logo"
      : watermarkConfig.logoChoice === "affiliated"
      ? "Affiliated Logo"
      : watermarkConfig.logoChoice === "ngo"
      ? "NGO Logo"
      : "Custom";

  const addElement = (type: ReportElement["type"]) => {
    if (type === "row") {
      const newElement: ReportElement = {
        id: generateId(),
        type: "row",
        region: activeRegion,
        content: "",
        fontSize: 14,
        fontWeight: 400,
        fontStyle: "normal",
        textDecoration: "none",
        color: "#1e293b",
        alignment: "left",
        isUrdu: false,
        marginTop: 8,
        marginBottom: 8,
        marginLeft: 0,
        marginRight: 0,
        children: [],
        gap: 4,
        rowGap: 4,
        columnGap: 8,
        rows: 1,
        columns: 2,
        rowHeights: ["auto"],
        columnWidths: ["1fr", "1fr"],
      };
      setPendingRowElement(newElement);
      setColumnConfigOpen(true);
      return;
    }

    const newElement: ReportElement = {
      id: generateId(),
      type,
      region: activeRegion,
      content:
        type === "text" ? "New Text" : type === "urdu-text" ? "نیا متن" : "",
      fontSize: 14,
      fontWeight: 400,
      fontStyle: "normal",
      textDecoration: "none",
      color: "#1e293b",
      alignment: type === "urdu-text" ? "right" : "left",
      isUrdu: type === "urdu-text",
      marginTop: 8,
      marginBottom: 8,
      marginLeft: 0,
      marginRight: 0,
      fieldPreset: "custom",
      ...(type === "logo"
        ? {
            logoChoice: "primary",
            logoSize: "md",
            logoRowSpan: 1,
            logoColSpan: 1,
            width: 64,
            height: 64,
            position: { x: 0, y: 0 },
          }
        : {}),
      ...(type === "divider"
        ? {
            dividerHeight: 2,
            dividerColor: "#cbd5e1",
            dividerStyle: "solid",
          }
        : {}),
      ...(type === "box"
        ? {
            children: [],
            padding: 12,
            backgroundColor: "#f8fafc",
            borderWidth: 1,
            borderColor: "#cbd5e1",
            borderRadius: 6,
            borderStyle: "solid",
          }
        : {}),
    };

    updateBodyElements((prev) => [...prev, newElement]);
    setSelectedElementId(newElement.id);
    setSelectedElementParentId(null);
  };

  const addFooterElement = (footerType: ReportElement["footerType"] = "simple") => {
    const newFooter: ReportElement = {
      id: generateId(),
      type: "footer",
      region: "footer",
      content: "",
      fontSize: 10,
      fontWeight: 400,
      fontStyle: "normal",
      textDecoration: "none",
      color: "#6b7280",
      alignment: "center",
      isUrdu: false,
      marginTop: 12,
      marginBottom: 0,
      marginLeft: 0,
      marginRight: 0,
      footerType,
      showPageNumber: true,
      footerText: "",
    };

    updateBodyElements((prev) => [...prev, newFooter]);
    setSelectedElementId(newFooter.id);
    setSelectedElementParentId(null);
    setActiveRegion("footer");
  };

  const handleColumnConfigConfirm = (
    columns: number,
    columnWidths: string[],
    rows: number,
    rowHeights: string[]
  ) => {
    if (pendingRowElement) {
      const cellChildren: ReportElement[][] = Array.from(
        { length: rows * columns },
        () => []
      );

      const newRow: ReportElement = {
        ...pendingRowElement,
        rows,
        columns,
        rowHeights,
        columnWidths,
        children: cellChildren,
      };

      updateBodyElements((prev) => [...prev, newRow]);
      setSelectedElementId(newRow.id);
      setSelectedElementParentId(null);
    }

    setColumnConfigOpen(false);
    setPendingRowElement(null);
  };

  const addElementToRowColumn = (
    rowId: string,
    rowIndex: number,
    columnIndex: number,
    elementType: ReportElement["type"]
  ) => {
    const newChild: ReportElement = {
      id: generateId(),
      type: elementType,
      content:
        elementType === "text"
          ? "Column Item"
          : elementType === "urdu-text"
          ? "کالم آئٹم"
          : "",
      fontSize: 12,
      fontWeight: 400,
      fontStyle: "normal",
      textDecoration: "none",
      color: "#1e293b",
      alignment: elementType === "urdu-text" ? "right" : "left",
      isUrdu: elementType === "urdu-text",
      marginTop: 4,
      marginBottom: 4,
      marginLeft: 0,
      marginRight: 0,
      fieldPreset: "custom",
      ...(elementType === "logo"
        ? {
            logoChoice: "primary",
            logoSize: "sm",
            logoRowSpan: 1,
            logoColSpan: 1,
            width: 48,
            height: 48,
          }
        : {}),
      ...(elementType === "divider"
        ? {
            dividerHeight: 1,
            dividerColor: "#cbd5e1",
            dividerStyle: "solid",
          }
        : {}),
      ...(elementType === "box"
        ? {
            children: [],
            padding: 8,
            backgroundColor: "#f8fafc",
            borderWidth: 1,
            borderColor: "#cbd5e1",
            borderRadius: 4,
            borderStyle: "solid",
          }
        : {}),
    };

    updateBodyElements((prev) =>
      prev.map((el) => {
        if (el.id !== rowId) return el;
        const children = (el.children || []) as ReportElement[][];
        const nextChildren = [...children];
        const cols = el.columns || 2;
        const cellIndex = rowIndex * cols + columnIndex;
        if (!nextChildren[cellIndex]) nextChildren[cellIndex] = [];
        nextChildren[cellIndex] = [...nextChildren[cellIndex], newChild];
        return { ...el, children: nextChildren };
      })
    );
  };

  const updateElement = (id: string, updates: Partial<ReportElement>) => {
    updateBodyElements((prev) =>
      prev.map((el) => {
        if (el.id === id) return { ...el, ...updates };

        if (el.type === "box" && Array.isArray(el.children)) {
          const children = el.children as ReportElement[];
          const idx = children.findIndex((child) => child.id === id);
          if (idx !== -1) {
            const nextChildren = [...children];
            nextChildren[idx] = { ...nextChildren[idx], ...updates };
            return { ...el, children: nextChildren };
          }
        }

        if (el.type === "row" && Array.isArray(el.children)) {
          const rowChildren = el.children as ReportElement[][];
          const nextRowChildren = rowChildren.map((cellChildren) => {
            if (!Array.isArray(cellChildren)) return cellChildren;
            return cellChildren.map((child) => {
              if (child.id === id) return { ...child, ...updates };
              if (child.type === "box" && Array.isArray(child.children)) {
                const boxChildren = child.children as ReportElement[];
                const nestedIdx = boxChildren.findIndex((nested) => nested.id === id);
                if (nestedIdx !== -1) {
                  const nextBoxChildren = [...boxChildren];
                  nextBoxChildren[nestedIdx] = {
                    ...nextBoxChildren[nestedIdx],
                    ...updates,
                  };
                  return { ...child, children: nextBoxChildren };
                }
              }
              return child;
            });
          });
          return { ...el, children: nextRowChildren };
        }

        return el;
      })
    );
  };

  const deleteElement = (id: string) => {
  updateBodyElements((prev) => {
    const deleteFromChildren = (
      children: ReportElement[] | ReportElement[][]
    ): ReportElement[] | ReportElement[][] => {
      if (!Array.isArray(children)) return children;

      // Row cells: ReportElement[][]
      if (children.length > 0 && Array.isArray(children[0])) {
        return (children as ReportElement[][]).map((cellChildren) =>
          cellChildren
            .filter((child) => child.id !== id)
            .map((child) => {
              if (child.type === "box" && Array.isArray(child.children)) {
                return {
                  ...child,
                  children: deleteFromChildren(child.children) as ReportElement[],
                };
              }
              return child;
            })
        );
      }

      // Box children: ReportElement[]
      return (children as ReportElement[])
        .filter((child) => child.id !== id)
        .map((child) => {
          if (child.type === "box" && Array.isArray(child.children)) {
            return {
              ...child,
              children: deleteFromChildren(child.children) as ReportElement[],
            };
          }
          return child;
        });
    };

    return prev
      .filter((el) => el.id !== id)
      .map((el) => {
        if (el.type === "box" && Array.isArray(el.children)) {
          return {
            ...el,
            children: deleteFromChildren(el.children) as ReportElement[],
          };
        }

        if (el.type === "row" && Array.isArray(el.children)) {
          return {
            ...el,
            children: deleteFromChildren(el.children) as ReportElement[][],
          };
        }

        return el;
      });
  });

  if (selectedElementId === id) {
    clearElementSelection();
  }
};

  const moveElement = (id: string, direction: "up" | "down") => {
    const currentElement = bodyElements.find((el) => el.id === id);
    if (!currentElement) return;

    const region = getElementRegion(currentElement);
    const regionIndexes = bodyElements
      .map((element, index) => ({ element, index }))
      .filter(({ element }) => getElementRegion(element) === region);

    const regionPosition = regionIndexes.findIndex(
      ({ element }) => element.id === id
    );
    if (regionPosition === -1) return;

    const swapRegionPosition =
      direction === "up" ? regionPosition - 1 : regionPosition + 1;

    if (swapRegionPosition < 0 || swapRegionPosition >= regionIndexes.length) {
      return;
    }

    const fromIndex = regionIndexes[regionPosition].index;
    const toIndex = regionIndexes[swapRegionPosition].index;

    const next = [...bodyElements];
    [next[fromIndex], next[toIndex]] = [next[toIndex], next[fromIndex]];
    updateBodyElements(() => next);
  };

  const handleLogoDragStart = (e: React.MouseEvent, elementId: string) => {
    e.preventDefault();
    const { element } = findElementAndParent(elementId);
    if (!element || element.type !== "logo") return;

    const startX = e.clientX - (element.position?.x || 0);
    const startY = e.clientY - (element.position?.y || 0);

    setDraggedElement({ id: elementId, startX, startY });
  };

  const handleLogoDrag = (e: React.MouseEvent) => {
    if (!draggedElement || !containerRef.current) return;
    e.preventDefault();

    const newX = e.clientX - draggedElement.startX;
    const newY = e.clientY - draggedElement.startY;

    updateElement(draggedElement.id, { position: { x: newX, y: newY } });
  };

  const handleLogoDragEnd = () => {
    setDraggedElement(null);
  };

  const findSelectedElement = (): ReportElement | null => {
    if (!selectedElementId) return null;
    const { element } = findElementAndParent(selectedElementId);
    return element;
  };
  const clearElementSelection = () => {
  setSelectedElementId(null);
  setSelectedElementParentId(null);
  setSelectedElementAnchor(null);
  setFloatingEditorVisible(false);
};

const openElementEditor = (
  e: React.MouseEvent,
  element: ReportElement,
  parentId: string | null = null
) => {
  e.stopPropagation();

  const containerRect = containerRef.current?.getBoundingClientRect();
  const targetRect = (e.currentTarget as HTMLElement).getBoundingClientRect();

  if (!containerRect) {
    setSelectedElementId(element.id);
    setSelectedElementParentId(parentId);
    setSelectedElementAnchor(null);
    setFloatingEditorVisible(true);
    return;
  }

  const panelWidth = 340;
  const gap = 12;

  const spaceOnRight = containerRect.right - targetRect.right;
  const placeRight = spaceOnRight >= panelWidth + gap;

  const anchorX = placeRight
    ? targetRect.right - containerRect.left + gap
    : targetRect.left - containerRect.left - panelWidth - gap;

  const anchorY = targetRect.top - containerRect.top;

  setSelectedElementId(element.id);
  setSelectedElementParentId(parentId);
  setSelectedElementAnchor({
    x: Math.max(8, anchorX),
    y: Math.max(8, anchorY),
    placement: placeRight ? "right" : "left",
  });
  setFloatingEditorVisible(true);
};

  const selectedElement = findSelectedElement();

  const renderElement = (
  element: ReportElement,
  isChild = false,
  parentId: string | null = null
): React.ReactNode => {
  const isSelected = selectedElementId === element.id;

  let displayContent = element.content;
  if (
    (element.type === "text" || element.type === "urdu-text") &&
    element.fieldPreset &&
    element.fieldPreset !== "custom"
  ) {
    displayContent = getFieldContent(element.fieldPreset);
  }

  const baseStyles: React.CSSProperties = {
    textAlign: element.alignment,
    marginTop: element.marginTop,
    marginBottom: element.marginBottom,
    marginLeft: element.marginLeft,
    marginRight: element.marginRight,
    cursor: element.type === "logo" ? "move" : "pointer",
    position: element.type === "logo" ? "relative" : "static",
    left: element.position?.x || 0,
    top: element.position?.y || 0,
    display: element.type === "logo" ? "inline-block" : "block",
    backgroundColor: element.fillColor || element.backgroundColor || "transparent",
    padding: element.padding || 0,
    borderRadius: element.borderRadius || 0,
    borderWidth: element.borderWidth || 0,
    borderColor: element.borderColor || "transparent",
    borderStyle: element.borderStyle || "solid",
    ...(isSelected
      ? {
          outline: "2px solid #3b82f6",
          outlineOffset: "2px",
        }
      : {}),
  };

  const textStyles: React.CSSProperties = {
    fontSize: element.fontSize,
    fontWeight: element.fontWeight,
    fontStyle: element.fontStyle,
    textDecoration: element.textDecoration,
    color: element.color,
    ...(element.isUrdu ? urduStyle : {}),
  };

  const handleClick = (e: React.MouseEvent) => {
    openElementEditor(e, element, parentId);
  };

  const renderDeleteButton = () => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        deleteElement(element.id);
      }}
      className="absolute -top-2 -right-2 z-20 h-6 w-6 rounded-full bg-red-500 text-white shadow hover:bg-red-600 flex items-center justify-center"
    >
      <Trash2 className="h-3 w-3" />
    </button>
  );

  if (element.type === "footer") {
    const footerType = element.footerType || "simple";

    return (
      <div
        key={element.id}
        style={{
          ...baseStyles,
          marginTop: element.marginTop || 12,
          paddingTop: 12,
          borderTop: "1px solid #e5e7eb",
        }}
        className="relative"
        onClick={handleClick}
      >
        {renderDeleteButton()}

        {footerType === "simple" && (
          <div
            style={{
              textAlign: "center",
              color: element.color,
              fontSize: element.fontSize,
            }}
          >
            {element.footerText || labFields.footerNote}
            {element.showPageNumber && (
              <span style={{ marginLeft: 16 }}>Page 1 of 1</span>
            )}
          </div>
        )}

        {footerType === "threeColumn" && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              color: element.color,
              fontSize: element.fontSize,
              gap: 12,
            }}
          >
            <div style={{ flex: 1, textAlign: "left" }}>{labFields.address}</div>
            <div style={{ flex: 1, textAlign: "center" }}>{labFields.contact}</div>
            <div style={{ flex: 1, textAlign: "right" }}>{labFields.email}</div>
          </div>
        )}

        {footerType === "withLogo" && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <div style={{ width: 48 }}>
              {logoUrls.primary ? (
                <img
                  src={logoUrls.primary}
                  alt="Logo"
                  style={{ width: 40, height: 40, objectFit: "contain" }}
                />
              ) : null}
            </div>

            <div
              style={{
                textAlign: "center",
                color: element.color,
                fontSize: element.fontSize,
                flex: 1,
              }}
            >
              {element.footerText || labFields.footerNote}
            </div>

            <div style={{ width: 48, textAlign: "right" }}>
              {element.showPageNumber && (
                <span style={{ color: element.color }}>P.1/1</span>
              )}
            </div>
          </div>
        )}

        {footerType === "legal" && (
          <div
            style={{
              textAlign: "center",
              color: element.color,
              fontSize: Math.max(8, element.fontSize - 1),
            }}
          >
            <div style={{ marginBottom: 4 }}>
              {element.footerText ||
                "This report is not valid for medico-legal purposes."}
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: Math.max(7, element.fontSize - 2),
                opacity: 0.7,
              }}
            >
              <span>Generated: {new Date().toLocaleDateString()}</span>
              {element.showPageNumber && <span>Page 1 of 1</span>}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (element.type === "divider") {
    return (
      <div
        key={element.id}
        style={baseStyles}
        className="relative"
        onClick={handleClick}
      >
        {renderDeleteButton()}
        <hr
          style={{
            border: "none",
            borderTop: `${element.dividerHeight || 2}px ${
              element.dividerStyle || "solid"
            } ${element.dividerColor || "#cbd5e1"}`,
            margin: 0,
          }}
        />
      </div>
    );
  }

  if (element.type === "box") {
    const boxChildren = (element.children || []) as ReportElement[];

    return (
      <div
        key={element.id}
        style={baseStyles}
        className="relative"
        onClick={handleClick}
      >
        {renderDeleteButton()}

        {boxChildren.map((child) => renderElement(child, true, element.id))}

        {boxChildren.length === 0 && (
          <div
            style={{
              color: "#9ca3af",
              fontStyle: "italic",
              padding: 8,
              textAlign: "center",
            }}
          >
            Empty box - click + to add
          </div>
        )}
      </div>
    );
  }

  if (element.type === "row") {
    const rows = element.rows || 1;
    const columns = element.columns || 2;
    const rowHeights = element.rowHeights || Array(rows).fill("auto");
    const columnWidths = element.columnWidths || Array(columns).fill("1fr");
    const rowChildren = (element.children || []) as ReportElement[][];
    const rowGap = element.rowGap ?? 4;
    const columnGap = element.columnGap ?? element.gap ?? 8;
    const coveredCells = new Set<number>();

    rowChildren.forEach((cellElements, sourceIdx) => {
      const primaryCellElement = cellElements?.[0];
      if (primaryCellElement?.type !== "logo") return;

      const spanRows = Math.max(1, primaryCellElement.logoRowSpan || 1);
      const spanCols = Math.max(1, primaryCellElement.logoColSpan || 1);
      const startRow = Math.floor(sourceIdx / columns);
      const startCol = sourceIdx % columns;

      for (let r = startRow; r < Math.min(rows, startRow + spanRows); r += 1) {
        for (let c = startCol; c < Math.min(columns, startCol + spanCols); c += 1) {
          const idx = r * columns + c;
          if (idx !== sourceIdx) coveredCells.add(idx);
        }
      }
    });

    return (
      <div
        key={element.id}
        style={{
          ...baseStyles,
          display: "grid",
          gridTemplateRows: rowHeights.join(" "),
          gridTemplateColumns: columnWidths.join(" "),
          rowGap,
          columnGap,
          minHeight: 50,
        }}
        className="relative"
        onClick={handleClick}
      >
        {renderDeleteButton()}

        {Array.from({ length: rows * columns }).map((_, cellIdx) => {
          if (coveredCells.has(cellIdx)) return null;

          const rowIdx = Math.floor(cellIdx / columns);
          const colIdx = cellIdx % columns;
          const cellElements = rowChildren[cellIdx] || [];
          const primaryCellElement = cellElements[0];

          const logoSpanRow =
            primaryCellElement?.type === "logo"
              ? Math.max(1, primaryCellElement.logoRowSpan || 1)
              : 1;
          const logoSpanCol =
            primaryCellElement?.type === "logo"
              ? Math.max(1, primaryCellElement.logoColSpan || 1)
              : 1;

          return (
            <div
              key={cellIdx}
              style={{
                border: isSelected ? "1px dashed #cbd5e1" : "none",
                borderRadius: 4,
                padding: primaryCellElement?.type === "logo" ? 0 : 4,
                minHeight: primaryCellElement?.type === "logo" ? 0 : 24,
                display: "flex",
                flexDirection: "column",
                gap: 2,
                alignItems:
                  primaryCellElement?.type === "logo"
                    ? primaryCellElement.alignment === "center"
                      ? "center"
                      : primaryCellElement.alignment === "right"
                      ? "flex-end"
                      : "flex-start"
                    : "stretch",
                justifyContent: "flex-start",
                gridRow:
                  logoSpanRow > 1
                    ? `span ${Math.min(logoSpanRow, rows - rowIdx)}`
                    : undefined,
                gridColumn:
                  logoSpanCol > 1
                    ? `span ${Math.min(logoSpanCol, columns - colIdx)}`
                    : undefined,
              }}
            >
              {cellElements.map((child) => renderElement(child, true, element.id))}
              {cellElements.length === 0 && (
                <div
                  style={{
                    color: "#9ca3af",
                    fontStyle: "italic",
                    fontSize: 10,
                    textAlign: "center",
                    padding: "4px 2px",
                  }}
                >
                  R{rowIdx + 1} C{colIdx + 1}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (element.type === "logo") {
    const logoUrl = getLogoUrl(element.logoChoice, element.customLogoUrl);
    const logoSize = LOGO_SIZE_MAP[element.logoSize || "md"] || 64;

    return (
      <div
        key={element.id}
        style={{
          ...baseStyles,
          display: "flex",
          width: "100%",
          justifyContent:
            element.alignment === "center"
              ? "center"
              : element.alignment === "right"
              ? "flex-end"
              : "flex-start",
          alignItems: "flex-start",
        }}
        className="relative"
        onClick={handleClick}
        onMouseDown={(e) => handleLogoDragStart(e, element.id)}
        onMouseMove={draggedElement?.id === element.id ? handleLogoDrag : undefined}
        onMouseUp={handleLogoDragEnd}
        onMouseLeave={handleLogoDragEnd}
      >
        {renderDeleteButton()}

        {logoUrl ? (
          <img
            src={logoUrl}
            alt="Logo"
            style={{
              width: element.width || logoSize,
              height: element.height || logoSize,
              objectFit: "contain",
              pointerEvents: "none",
              transition: "width 0.2s, height 0.2s",
            }}
            draggable={false}
          />
        ) : (
          <div
            style={{
              width: element.width || logoSize,
              height: element.height || logoSize,
              backgroundColor: "#f1f5f9",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px dashed #cbd5e1",
              borderRadius: 8,
            }}
          >
            <ImageIcon className="h-6 w-6 text-gray-400" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      key={element.id}
      style={baseStyles}
      className="relative"
      onClick={handleClick}
    >
      {renderDeleteButton()}
      <span style={textStyles}>
        {displayContent || (element.isUrdu ? "نیا متن" : "New Text")}
      </span>
    </div>
  );
};

  const exportToPDF = async () => {
    if (!previewRef.current) return;

    try {
      const canvas = await html2canvas(previewRef.current, {
        width: PAGE_WIDTH,
        height: PAGE_HEIGHT,
        scale: 2,
        backgroundColor: "#ffffff",
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      pdf.addImage(imgData, "PNG", 0, 0, 210, 297);
      pdf.save("report-template.pdf");
    } catch (error) {
      console.error("PDF export failed:", error);
    }
  };

  const renderTopLevelElement = (
  element: ReportElement,
  idx: number,
  regionElements: ReportElement[]
) => (
  <div key={element.id} className="relative group">
    <div className="absolute -left-10 top-1/2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 flex flex-col gap-1 z-10">
      <Button
        size="sm"
        variant="ghost"
        className="h-7 w-7 p-0"
        onClick={() => moveElement(element.id, "up")}
        disabled={idx === 0}
      >
        <ArrowUp className="h-3 w-3" />
      </Button>

      <Button
        size="sm"
        variant="ghost"
        className="h-7 w-7 p-0"
        onClick={() => moveElement(element.id, "down")}
        disabled={idx === regionElements.length - 1}
      >
        <ArrowDown className="h-3 w-3" />
      </Button>
    </div>

    {renderElement(element)}

    {element.type === "row" && (
      <div className="ml-4 mt-2 opacity-0 transition-opacity group-hover:opacity-100">
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => {
            setSelectedRowForAdd(element);
            setAddToRowOpen(true);
          }}
        >
          <Plus className="mr-1 h-3 w-3" />
          Add to Column
        </Button>
      </div>
    )}

    {element.type === "box" && (
      <div className="ml-4 mt-2 opacity-0 transition-opacity group-hover:opacity-100">
        <Select
          onValueChange={(value) => {
            const v = value as ReportElement["type"];
            const newChild: ReportElement = {
              id: generateId(),
              type: v,
              content: v === "text" ? "New Item" : v === "urdu-text" ? "نیا متن" : "",
              fontSize: 12,
              fontWeight: 400,
              fontStyle: "normal",
              textDecoration: "none",
              color: "#1e293b",
              alignment: v === "urdu-text" ? "right" : "left",
              isUrdu: v === "urdu-text",
              marginTop: 4,
              marginBottom: 4,
              marginLeft: 0,
              marginRight: 0,
              fieldPreset: "custom",
              ...(v === "logo" ? { logoChoice: "primary", logoSize: "sm" } : {}),
            };

            updateBodyElements((prev) =>
              prev.map((el) =>
                el.id === element.id
                  ? {
                      ...el,
                      children: [...((el.children || []) as ReportElement[]), newChild],
                    }
                  : el
              )
            );
          }}
        >
          <SelectTrigger className="h-7 w-36 text-xs">
            <SelectValue placeholder="+ Add to box" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="text">English Text</SelectItem>
            <SelectItem value="urdu-text">Urdu Text</SelectItem>
            <SelectItem value="logo">Logo</SelectItem>
            <SelectItem value="divider">Divider</SelectItem>
            <SelectItem value="box">Box</SelectItem>
          </SelectContent>
        </Select>
      </div>
    )}
  </div>
);
  const renderElementEditor = () => {
  if (!selectedElement) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-xs">Type</Label>
          <div className="mt-1 rounded-md border bg-slate-50 px-3 py-2 text-sm capitalize">
            {selectedElement.type}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => deleteElement(selectedElement.id)}
          >
            <Trash2 className="mr-1 h-4 w-4" />
            Delete
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={clearElementSelection}
          >
            Close
          </Button>
        </div>
      </div>

      {(selectedElement.type === "text" ||
        selectedElement.type === "urdu-text") && (
        <>
          <div>
            <Label className="text-xs">Field Preset</Label>
            <Select
              value={selectedElement.fieldPreset || "custom"}
              onValueChange={(value) =>
                updateElement(selectedElement.id, {
                  fieldPreset: value as ReportElement["fieldPreset"],
                })
              }
            >
              <SelectTrigger className="mt-1 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FIELD_PRESET_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {(selectedElement.fieldPreset || "custom") === "custom" && (
            <div>
              <Label className="text-xs">Content</Label>
              <Textarea
                value={selectedElement.content}
                onChange={(e) =>
                  updateElement(selectedElement.id, { content: e.target.value })
                }
                rows={3}
                className="mt-1"
                style={selectedElement.isUrdu ? urduStyle : undefined}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Font Size</Label>
              <Input
                type="number"
                value={selectedElement.fontSize}
                min={8}
                max={48}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    fontSize: Number(e.target.value) || 12,
                  })
                }
                className="mt-1 h-9"
              />
            </div>

            <div>
              <Label className="text-xs">Font Weight</Label>
              <Input
                type="number"
                value={selectedElement.fontWeight}
                min={100}
                max={900}
                step={100}
                onChange={(e) =>
                  updateElement(selectedElement.id, {
                    fontWeight: Number(e.target.value) || 400,
                  })
                }
                className="mt-1 h-9"
              />
            </div>

            <div>
              <Label className="text-xs">Alignment</Label>
              <Select
                value={selectedElement.alignment}
                onValueChange={(value) =>
                  updateElement(selectedElement.id, {
                    alignment: value as ReportElement["alignment"],
                  })
                }
              >
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="left">Left</SelectItem>
                  <SelectItem value="center">Center</SelectItem>
                  <SelectItem value="right">Right</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Text Color</Label>
              <Input
                type="color"
                value={selectedElement.color}
                onChange={(e) =>
                  updateElement(selectedElement.id, { color: e.target.value })
                }
                className="mt-1 h-9 p-1"
              />
            </div>

            <div>
              <Label className="text-xs">Font Style</Label>
              <Select
                value={selectedElement.fontStyle}
                onValueChange={(value) =>
                  updateElement(selectedElement.id, {
                    fontStyle: value as ReportElement["fontStyle"],
                  })
                }
              >
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="italic">Italic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Decoration</Label>
              <Select
                value={selectedElement.textDecoration}
                onValueChange={(value) =>
                  updateElement(selectedElement.id, {
                    textDecoration: value as ReportElement["textDecoration"],
                  })
                }
              >
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="underline">Underline</SelectItem>
                  <SelectItem value="line-through">Line-through</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </>
      )}

      {/* Yahan se neeche existing logo/divider/box/footer/margin editors exactly same rakh do */}
      {/* Bas jo existing controls tumhare function me already hain unhein yahin continue kar do */}
    </div>
  );
};

  return (
    <>
      <ColumnConfigDialog
        open={columnConfigOpen}
        onClose={() => {
          setColumnConfigOpen(false);
          setPendingRowElement(null);
        }}
        onConfirm={handleColumnConfigConfirm}
        initialRows={pendingRowElement?.rows || 1}
        initialColumns={pendingRowElement?.columns || 2}
        initialWidths={pendingRowElement?.columnWidths || ["1fr", "1fr"]}
        initialRowHeights={pendingRowElement?.rowHeights || ["auto"]}
      />

      {selectedRowForAdd && (
        <AddToRowDialog
          open={addToRowOpen}
          onClose={() => {
            setAddToRowOpen(false);
            setSelectedRowForAdd(null);
          }}
          rowElement={selectedRowForAdd}
          onAddElement={addElementToRowColumn}
        />
      )}

      <div className="flex h-full bg-gray-100" style={{ minHeight: "100vh" }}>
        <div className="flex-1 p-6 overflow-auto">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-xl font-semibold">A4 Report Designer</h2>
              <p className="text-sm text-gray-500">
                Fixed A4 preview · header/body/footer resize without page stretch
              </p>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFieldManager((prev) => !prev)}
              >
                <Edit3 className="mr-2 h-4 w-4" />
                {showFieldManager ? "Hide" : "Edit"} Fields
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={undoLastChange}
                disabled={undoStack.length === 0}
              >
                <Undo2 className="mr-2 h-4 w-4" />
                Undo
              </Button>

              <Button size="sm" onClick={exportToPDF}>
                <Download className="mr-2 h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>

          {showFieldManager && (
            <div className="bg-white rounded-lg p-4 mb-4 border shadow-sm">
              <h3 className="font-medium mb-3">
                Field Values (used in text presets)
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Lab Name (English)</Label>
                  <Input
                    value={labFields.labNameEnglish}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        labNameEnglish: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>

                <div>
                  <Label className="text-xs">Lab Name (Urdu)</Label>
                  <Input
                    value={labFields.labNameUrdu}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        labNameUrdu: e.target.value,
                      }))
                    }
                    className="h-8"
                    style={urduStyle}
                  />
                </div>

                <div>
                  <Label className="text-xs">Tagline</Label>
                  <Input
                    value={labFields.tagline}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        tagline: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>

                <div>
                  <Label className="text-xs">Address</Label>
                  <Input
                    value={labFields.address}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>

                <div>
                  <Label className="text-xs">Contact</Label>
                  <Input
                    value={labFields.contact}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        contact: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>

                <div>
                  <Label className="text-xs">Email</Label>
                  <Input
                    value={labFields.email}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>

                <div className="col-span-2">
                  <Label className="text-xs">Footer Note</Label>
                  <Input
                    value={labFields.footerNote}
                    onChange={(e) =>
                      setLabFields((prev) => ({
                        ...prev,
                        footerNote: e.target.value,
                      }))
                    }
                    className="h-8"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FIXED: Tabs for Header and Footer */}
          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              setActiveTab(value as "header" | "footer");
              setActiveRegion(value as ReportDesignerRegion);
            }}
            className="mb-4"
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value="header">Header Region</TabsTrigger>
              <TabsTrigger value="footer">Footer Region</TabsTrigger>
            </TabsList>

            <TabsContent value="header" className="mt-4">
              <div className="flex gap-2 flex-wrap bg-white p-3 rounded-lg border shadow-sm">
                <Button size="sm" variant="outline" onClick={() => addElement("text")}>
                  <Type className="mr-1 h-4 w-4" />
                  English
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addElement("urdu-text")}
                >
                  <Languages className="mr-1 h-4 w-4" />
                  Urdu
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addElement("divider")}
                >
                  <Minus className="mr-1 h-4 w-4" />
                  Line
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("box")}>
                  <Square className="mr-1 h-4 w-4" />
                  Box
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("logo")}>
                  <ImageIcon className="mr-1 h-4 w-4" />
                  Logo
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("row")}>
                  <Columns className="mr-1 h-4 w-4" />
                  Row
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="footer" className="mt-4">
              <div className="flex gap-2 flex-wrap bg-white p-3 rounded-lg border shadow-sm">
                <Button size="sm" variant="outline" onClick={() => addElement("text")}>
                  <Type className="mr-1 h-4 w-4" />
                  English
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addElement("urdu-text")}
                >
                  <Languages className="mr-1 h-4 w-4" />
                  Urdu
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => addElement("divider")}
                >
                  <Minus className="mr-1 h-4 w-4" />
                  Line
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("box")}>
                  <Square className="mr-1 h-4 w-4" />
                  Box
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("logo")}>
                  <ImageIcon className="mr-1 h-4 w-4" />
                  Logo
                </Button>

                <Button size="sm" variant="outline" onClick={() => addElement("row")}>
                  <Columns className="mr-1 h-4 w-4" />
                  Row
                </Button>

                <Button
                  size="sm"
                  variant="default"
                  onClick={() => addFooterElement("simple")}
                  className="ml-auto bg-blue-600 hover:bg-blue-700"
                >
                  <Layout className="mr-1 h-4 w-4" />
                  Add Footer Element
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          <div className="flex justify-center">
            <div
              className="bg-gray-200 p-4 rounded-lg overflow-auto"
              style={{ maxHeight: "85vh" }}
            >
              <div
                ref={previewRef}
                className="bg-white shadow-2xl relative"
                style={{
                  width: PAGE_WIDTH * PREVIEW_SCALE,
                  height: PAGE_HEIGHT * PREVIEW_SCALE,
                  boxSizing: "border-box",
                  border: "1px solid #e5e7eb",
                  padding: `${PAGE_MARGINS.top}px ${PAGE_MARGINS.right}px ${PAGE_MARGINS.bottom}px ${PAGE_MARGINS.left}px`,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden", // CRITICAL: Keep overflow hidden to prevent scrolling
                }}
              >
                <div
                  ref={containerRef}
                  style={{
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    gap: REGION_GAP,
                    height: availableContentHeight,
                    overflow: "hidden", // CRITICAL: Prevent internal overflow
                  }}
                >
                  {/* Header Region - Fixed height, no overflow */}
                  <div
                    style={{
                      ...REGION_CARD_STYLES,
                      height: clampedHeaderHeight,
                      flexShrink: 0,
                      overflow: "auto", // Allow scrolling within header if content exceeds
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                        HEADER REGION
                      </p>
                      <p className="text-xs text-blue-400">
                        Reserved · {headerElements.length} item(s)
                      </p>
                    </div>

                    <div className="space-y-2">
                      {headerElements.length > 0 ? (
                        headerElements.map((element, idx) =>
                          renderTopLevelElement(element, idx, headerElements)
                        )
                      ) : (
                        <div className="h-full min-h-[80px] flex flex-col items-center justify-center text-center text-gray-400 border border-dashed border-gray-300 rounded-lg">
                          <p className="font-medium">Header is empty</p>
                          <p className="text-xs mt-1">
                            Add logos, titles, address, registration chip, and branding here.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Body Region - Automatically calculated height */}
                  <div
                    style={{
                      ...BODY_REGION_STYLES,
                      height: computedBodyHeight,
                      flexShrink: 0,
                    }}
                  >
                    {watermarkConfig.enabled && watermarkLogoUrl && (
                      <img
                        src={watermarkLogoUrl}
                        alt="Watermark"
                        style={{
                          position: "absolute",
                          left: "50%",
                          top: "50%",
                          transform: "translate(-50%, -50%)",
                          width: watermarkConfig.size,
                          maxWidth: "62%",
                          maxHeight: "75%",
                          objectFit: "contain",
                          opacity: watermarkConfig.opacity,
                          pointerEvents: "none",
                          userSelect: "none",
                        }}
                      />
                    )}

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        BODY REGION
                      </p>

                      <div className="flex gap-2">
                        <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-slate-600 border">
                          Height: {computedBodyHeight}px
                        </span>
                        <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] text-slate-600 border">
                          Watermark: {watermarkConfig.enabled ? "On" : "Off"}
                        </span>
                      </div>
                    </div>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10">
                      <Layout className="h-10 w-10 text-gray-300 mb-3" />
                      <p className="text-sm font-medium text-gray-500">
                        Report Body / Result Area
                      </p>
                      <p className="text-xs text-gray-400 mt-2 max-w-lg leading-5">
                        Test results, remarks, tables, graphs, interpretation, and
                        narrative sections will render here. Header and footer resize
                        only redistribute inner layout and keep A4 fixed.
                      </p>

                      {watermarkConfig.enabled && (
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                          <span className="rounded-full bg-white/85 px-3 py-1 text-xs text-slate-700 border">
                            Opacity {Math.round(watermarkConfig.opacity * 100)}%
                          </span>
                          <span className="rounded-full bg-white/85 px-3 py-1 text-xs text-slate-700 border">
                            Size {watermarkConfig.size}px
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Region - Fixed height, no overflow */}
                  <div
                    style={{
                      ...REGION_CARD_STYLES,
                      height: clampedFooterHeight,
                      flexShrink: 0,
                      overflow: "auto", // Allow scrolling within footer if content exceeds
                      transform: `translateY(-${footerOffsetY}px)`,
                    }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                        FOOTER REGION
                      </p>
                      <p className="text-xs text-blue-400">
                        Bottom Reserved · {footerElements.length} item(s)
                      </p>
                    </div>

                    <div className="space-y-2">
                      {footerElements.length > 0 ? (
                        footerElements.map((element, idx) =>
                          renderTopLevelElement(element, idx, footerElements)
                        )
                      ) : (
                        <div className="h-full min-h-[80px] flex flex-col items-center justify-center text-center text-gray-400 border border-dashed border-gray-300 rounded-lg">
                          <p className="font-medium">Footer is empty</p>
                          <p className="text-xs mt-1">
                            Add doctors, signatures, disclaimer, powered-by text,
                            and page number here.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="w-[380px] border-l bg-white p-4 overflow-auto">
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">Body Watermark</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Watermark controls, header/footer sizing, and footer adjustment.
                  </p>
                </div>

                <Switch
                  checked={watermarkConfig.enabled}
                  onCheckedChange={(checked) =>
                    setWatermarkConfig((prev) => ({
                      ...prev,
                      enabled: checked,
                    }))
                  }
                />
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <Label className="text-xs">Watermark Logo / Icon</Label>
                  <Select
                    value={watermarkConfig.logoChoice}
                    onValueChange={(value) =>
                      setWatermarkConfig((prev) => ({
                        ...prev,
                        logoChoice: value as ReportDesignerLogoChoice,
                      }))
                    }
                  >
                    <SelectTrigger className="h-9 mt-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">Primary Logo</SelectItem>
                      <SelectItem value="affiliated">Affiliated Logo</SelectItem>
                      <SelectItem value="ngo">NGO Logo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-lg border bg-white p-3">
                  <div className="text-xs text-slate-500 mb-2">
                    Selected Watermark Preview
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="h-16 w-16 rounded-lg border bg-slate-50 flex items-center justify-center overflow-hidden">
                      {watermarkLogoUrl ? (
                        <img
                          src={watermarkLogoUrl}
                          alt="Selected watermark"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <ImageIcon className="h-6 w-6 text-slate-400" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-700">
                        {watermarkPreviewLabel}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {watermarkLogoUrl ? "Preview loaded" : "No logo available"}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Opacity</Label>
                    <span className="text-xs font-medium text-slate-600">
                      {Math.round(watermarkConfig.opacity * 100)}%
                    </span>
                  </div>

                  <Slider
                    value={[watermarkConfig.opacity]}
                    onValueChange={([value]) =>
                      setWatermarkConfig((prev) => ({
                        ...prev,
                        opacity: value,
                      }))
                    }
                    min={0.03}
                    max={0.35}
                    step={0.01}
                    className="mt-3"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Size</Label>
                    <span className="text-xs font-medium text-slate-600">
                      {watermarkConfig.size}px
                    </span>
                  </div>

                  <Slider
                    value={[watermarkConfig.size]}
                    onValueChange={([value]) =>
                      setWatermarkConfig((prev) => ({
                        ...prev,
                        size: value,
                      }))
                    }
                    min={100}
                    max={360}
                    step={5}
                    className="mt-3"
                  />
                </div>

                <Separator />

                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Header Region Height</Label>
                    <span className="text-xs font-medium text-slate-600">
                      {headerRegionHeight}px
                    </span>
                  </div>

                  <Slider
                    value={[headerRegionHeight]}
                    onValueChange={([value]) => setHeaderRegionHeight(value)}
                    min={80}
                    max={maxHeaderHeight}
                    step={5}
                    className="mt-3"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Footer Region Height</Label>
                    <span className="text-xs font-medium text-slate-600">
                      {footerRegionHeight}px
                    </span>
                  </div>

                  <Slider
                    value={[footerRegionHeight]}
                    onValueChange={([value]) => setFooterRegionHeight(value)}
                    min={80}
                    max={maxFooterHeight}
                    step={5}
                    className="mt-3"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Footer Distance From Bottom</Label>
                    <span className="text-xs font-medium text-slate-600">
                      {footerOffsetY}px
                    </span>
                  </div>

                  <Slider
                    value={[footerOffsetY]}
                    onValueChange={([value]) => setFooterOffsetY(value)}
                    min={0}
                    max={80}
                    step={1}
                    className="mt-3"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                    Body: {computedBodyHeight}px
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                    Header: {clampedHeaderHeight}px
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
                    Footer: {clampedFooterHeight}px
                  </span>
                </div>
              </div>
            </div>

            {floatingEditorVisible && selectedElement && selectedElementAnchor && (
  <div
    className="absolute z-50 w-[340px] rounded-xl border border-slate-200 bg-white p-4 shadow-2xl"
    style={{
      left: selectedElementAnchor.x,
      top: selectedElementAnchor.y,
      maxHeight: "70vh",
      overflowY: "auto",
    }}
    onClick={(e) => e.stopPropagation()}
  >
    {renderElementEditor()}
  </div>
)}
          </div>
        </div>
      </div>
    </>
  );
};

export default EnhancedReportDesigner;