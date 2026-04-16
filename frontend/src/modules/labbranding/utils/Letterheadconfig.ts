// ============================================================
// letterheadConfig.ts (Enhanced + Urdu PDF Fixes)
// ============================================================

import { AuthorityLogoKey } from "@/constants/authorityLogos";
import { getUrduFontkitFont } from "@/lib/pdfFonts";

export type LogoPosition = "left" | "center" | "right";
export type LogoPlacement = "header" | "footer";
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl";
export type LogoType =
    | "primary"
    | "affiliated"
    | "ngo"
    | "accreditation"
    | "government"
    | "authority"
    | "custom";

export const AUTHORITY_TYPES: LogoType[] = ["authority", "government", "accreditation"];
export const MAX_AUTHORITY_HEADER_LOGOS = 4;

export function isAuthorityType(type: LogoType): boolean {
    return AUTHORITY_TYPES.includes(type);
}

export interface LogoSlot {
    id: string;
    type: LogoType;
    url: string;
    label?: string;
    position: LogoPosition;
    placement?: LogoPlacement;
    size: LogoSize;
    order: number;
    showInPDF?: boolean;
    showInPreview?: boolean;
}

export const MAX_HEADER_LOGOS = 6;
export const MAX_FOOTER_LOGOS = 4;

export const LOGO_SIZE_MAP: Record<LogoSize, { width: number; maxHeight: number }> = {
    xs: { width: 32, maxHeight: 40 },
    sm: { width: 48, maxHeight: 56 },
    md: { width: 64, maxHeight: 72 },
    lg: { width: 80, maxHeight: 90 },
    xl: { width: 100, maxHeight: 110 },
};

export function isValidLogoUrl(url: string | undefined | null): boolean {
    if (!url) return false;
    if (url === "undefined" || url === "null") return false;
    if (url.startsWith("FIREBASE_URL")) return false;
    return true;
}

export type SingleEnglishAlignment = "left" | "center";

export type NameLayout =
    | "side-by-side"
    | "urdu-top-english-bottom"
    | "english-top-urdu-bottom";

export type NameSizePreset = "auto" | "sm" | "md" | "lg" | "xl";

export interface LabNameConfig {
    english?: string;
    urdu?: string;
    showEnglish: boolean;
    showUrdu: boolean;

    // New
    nameLayout?: NameLayout;
    singleEnglishAlignment?: SingleEnglishAlignment;

    // Preset-based user-friendly size control
    englishSizePreset?: NameSizePreset;
    urduSizePreset?: NameSizePreset;

    // Advanced/manual override
    englishFontSizeOverride?: number;
    urduFontSizeOverride?: number;

    // Per-name styling
    englishNameColor?: string;
    urduNameColor?: string;
    englishNameBold?: boolean;
    englishNameItalic?: boolean;
    urduNameBold?: boolean;
    urduNameItalic?: boolean;

    urduRenderMode?: "fit-single-line" | "allow-wrap";
    minUrduFontSize?: number;
}

export function applyNameSizePreset(
    base: number,
    preset: NameSizePreset = "auto"
): number {
    switch (preset) {
        case "sm":
            return base - 2;
        case "md":
            return base;
        case "lg":
            return base + 2;
        case "xl":
            return base + 4;
        case "auto":
        default:
            return base;
    }
}

export function resolveNameFontSize(
    text: string,
    isUrdu = false,
    base = 24
): number {
    const len = text?.length ?? 0;
    if (len === 0) return base;
    if (len > 40) return base - 8;
    if (len > 32) return base - 6;
    if (len > 25) return base - 4;
    if (len > 18) return base - 2;
    if (len < 8) return base + 4;
    return base;
}

export type HeaderLayout =
    | "logo-left-name-right"       // IDC / LabFlow
    | "name-center-logos-sides"    // Traditional (3‑column)
    | "logo-center-stacked"        // Welfare
    | "split-three-col";           // (future)

// Registration chip positioning
export type ChipPosition = "top-right" | "bottom-right" | "inline";

// Header strip options
export interface HeaderStrip {
    enabled: boolean;
    taglineInStrip?: boolean;      // tagline inside colored bar
    backgroundColor?: string;       // defaults to themeColor
    accentColor?: string;           // second strip color (for IDC)
    showSecondStrip?: boolean;      // IDC-style second strip
}

// Address formatting
export type AddressFormat = "single" | "multi"; // multi = split by commas

export type ContactTextSizePreset = "auto" | "sm" | "md" | "lg" | "xl";

export interface ContactStyleConfig {
    // Address block = address + city
    addressColor?: string;
    addressSizePreset?: ContactTextSizePreset;
    addressFontSizeOverride?: number;
    addressBold?: boolean;
    addressItalic?: boolean;

    // Contact block = phone + email
    contactColor?: string;
    contactSizePreset?: ContactTextSizePreset;
    contactFontSizeOverride?: number;
    contactBold?: boolean;
    contactItalic?: boolean;
}

export interface SpacingConfig {
    headerPadding: number;
    headerMarginBottom: number;
    logoSpacing: number;
    nameSpacing: number;
    sectionSpacing: number;
    footerPadding: number;
    footerMarginTop: number;
}

export interface AlignmentConfig {
    headerAlignment: "left" | "center" | "right";
    nameAlignment: "left" | "center" | "right";
    contactAlignment: "left" | "center" | "right";
    footerAlignment: "left" | "center" | "right";
}

export type ReportDesignerElementType =
    | "text"
    | "logo"
    | "divider"
    | "row"
    | "box"
    | "urdu-text"
    | "footer";

export type ReportDesignerFieldPreset =
    | "custom"
    | "labNameEnglish"
    | "labNameUrdu"
    | "tagline"
    | "address"
    | "contact"
    | "email"
    | "footerNote"
    | "pageNumber";

export type ReportDesignerLogoChoice = "primary" | "affiliated" | "ngo" | "custom";

export type ReportDesignerFooterType = "simple" | "threeColumn" | "withLogo" | "legal";
export type ReportDesignerRegion = "header" | "footer";

export interface ReportDesignerElement {
    id: string;
    type: ReportDesignerElementType;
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
    fieldPreset?: ReportDesignerFieldPreset;
    logoChoice?: ReportDesignerLogoChoice;
    customLogoUrl?: string;
    logoSize?: "xs" | "sm" | "md" | "lg" | "xl";
    logoRowSpan?: number;
    logoColSpan?: number;
    width?: number;
    height?: number;
    position?: { x: number; y: number };
    children?: ReportDesignerElement[] | ReportDesignerElement[][];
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
    footerType?: ReportDesignerFooterType;
    showPageNumber?: boolean;
    footerText?: string;
}

export interface ReportDesignerConfig {
    enabled: boolean;
    pageMargins: { top: number; right: number; bottom: number; left: number };
    showPageBorder: boolean;
    borderWidth: number;
    borderColor: string;
    lineSpacing: number;
    pageWidth: number;
    pageHeight: number;
    footerOffsetY: number;
    watermark: {
        enabled: boolean;
        opacity: number;
        logoChoice: ReportDesignerLogoChoice;
        size: number;
    };
    bodyElements: ReportDesignerElement[];
}

export function applyContactSizePreset(
    base: number,
    preset: ContactTextSizePreset = "auto"
): number {
    switch (preset) {
        case "sm":
            return base - 1;
        case "md":
            return base;
        case "lg":
            return base + 1;
        case "xl":
            return base + 2;
        case "auto":
        default:
            return base;
    }
}

// Welfare-specific footer
export interface WelfareFooter {
    enabled: boolean;
    showAddress?: boolean;
    showContactBar?: boolean;
}

export interface LetterheadConfig {
    tenantId: string;
    version: number;
    layout: HeaderLayout;

    // Lab name
    nameConfig: LabNameConfig;

    // Tagline
    tagline?: string;

    // Contact
    contactStyle?: ContactStyleConfig;

    //address
    address: string;
    city?: string;
    contact: string;
    email?: string;

    // Colors
    themeColor: string;
    accentColor: string;

    // Logos
    logoSlots: LogoSlot[];

    // Authority / regulatory logos
    // authorityLogos?: AuthorityLogoKey[];

    // Watermark
    watermark?: {
        enabled: boolean;
        url?: string;
        opacity?: number;
    };

    // Registration
    registration?: {
        enabled: boolean;
        number: string;
        showOnReport: boolean;
        showOnInvoice: boolean;
        position?: ChipPosition;      // default "bottom-right"
        textColor?: string;           // default "#ffffff"
    };

    // Header strip (IDC-specific)
    headerStrip?: HeaderStrip;

    // Address formatting
    addressFormat?: AddressFormat;  // default "single"

    // Footer
    footer: {
        note?: string;
        legalDisclaimer?: string;
        showLegalDisclaimer: boolean;
        poweredBy?: string;
        showPageNumber: boolean;
        showOnInvoice: boolean;

        // Footer styling
        noteColor?: string;
        noteSizePreset?: ContactTextSizePreset;
        noteBold?: boolean;
        noteItalic?: boolean;

        addressColor?: string;
        addressSizePreset?: ContactTextSizePreset;
        addressBold?: boolean;
        addressItalic?: boolean;

        contactColor?: string;
        contactSizePreset?: ContactTextSizePreset;
        contactBold?: boolean;
        contactItalic?: boolean;

        noteFontSizeOverride?: number;
        addressFontSizeOverride?: number;
        contactFontSizeOverride?: number;
    };

    // Welfare / NGO extension
    welfare?: {
        enabled: boolean;
        ngoName?: string;
        projectText?: string;
        footer?: WelfareFooter;       // Welfare-specific footer options
    };

    spacing?: SpacingConfig;
    alignment?: AlignmentConfig;
    reportDesigner?: ReportDesignerConfig;
}

// Helper: get logos for position (defaults to header placement for backward compat)
export function getLogosByPosition(
    slots: LogoSlot[],
    position: LogoPosition,
    forPDF = false,
    placement: LogoPlacement = "header"
): LogoSlot[] {
    return slots
        .filter((s) => {
            if ((s.placement ?? "header") !== placement) return false;
            if (s.position !== position) return false;
            if (forPDF && s.showInPDF === false) return false;
            if (!forPDF && s.showInPreview === false) return false;
            return true;
        })
        .sort((a, b) => a.order - b.order);
}

// Helper: get all footer logos (sorted by order)
export function getFooterLogos(slots: LogoSlot[], forPDF = false): LogoSlot[] {
    return slots
        .filter((s) => {
            if ((s.placement ?? "header") !== "footer") return false;
            if (forPDF && s.showInPDF === false) return false;
            if (!forPDF && s.showInPreview === false) return false;
            return true;
        })
        .sort((a, b) => a.order - b.order)
        .slice(0, MAX_FOOTER_LOGOS);
}

export function getPrimaryLogo(slots: LogoSlot[]): LogoSlot | undefined {
    return slots.find((s) => s.type === "primary") ?? slots[0];
}

export function resolveWatermarkUrl(config: LetterheadConfig): string {
    if (config.watermark?.url) return config.watermark.url;
    return getPrimaryLogo(config.logoSlots)?.url ?? "/default.png";
}

// Format address into multiple lines (for traditional format)
export function formatAddressLines(address: string, city?: string): string[] {
    if (!address || address.trim() === "") return ["N/A"];

    let cleanAddress = address.trim();

    if (city && city.trim() !== "") {
        const cityTrimmed = city.trim();
        const cityPattern = new RegExp(`,\\s*${cityTrimmed}$`, 'i');
        cleanAddress = cleanAddress.replace(cityPattern, '');
    }

    cleanAddress = cleanAddress
        .replace(/\s*,\s*/g, ", ")
        .replace(/,\s*,/g, ",")
        .replace(/\s+/g, " ")
        .trim();

    let lines = cleanAddress
        .split(",")
        .map(line => line.trim())
        .filter(line => line !== "");

    if (city && city.trim() !== "") {
        const cityLower = city.trim().toLowerCase();
        const cityExists = lines.some(line => line.toLowerCase().includes(cityLower));
        if (!cityExists && lines.length > 0) {
            lines[lines.length - 1] = `${lines[lines.length - 1]}, ${city.trim()}`;
        }
    }

    return lines;
}

// -----------------------------------------------------------
// MIGRATION HELPER (UPDATED FOR ENHANCED CONFIG)
// Convert old flat props → enhanced LetterheadConfig
// -----------------------------------------------------------

export function migrateToLetterheadConfig(
    old: Record<string, any>,
    tenantId: string
): LetterheadConfig {
    // Map legacy letterheadFormat -> LetterheadConfig.layout
    const LEGACY_FORMAT_MAP: Record<string, LetterheadConfig["layout"]> = {
        labflow: "logo-left-name-right",
        IDC: "logo-left-name-right",
        traditional: "name-center-logos-sides",
        welfare: "logo-center-stacked",
    };

    const logos: LogoSlot[] = [];

    if (isValidLogoUrl(old.logoUrl)) {
        logos.push({
            id: "logo_primary",
            type: "primary",
            url: old.logoUrl,
            position: "left",
            placement: "header",
            size: "lg",
            order: 0,
            showInPDF: true,
            showInPreview: true,
        });
    }

    if (isValidLogoUrl(old.affiliatedlogoUrl)) {
        logos.push({
            id: "logo_affiliated",
            type: "affiliated",
            url: old.affiliatedlogoUrl,
            position: "right",
            placement: "header",
            size: "md",
            order: 0,
            showInPDF: true,
            showInPreview: true,
        });
    }

    // NGO logo (agar pehle se ho to)
    if (isValidLogoUrl(old.ngoLogoUrl)) {
        logos.push({
            id: "logo_ngo",
            type: "ngo",
            url: old.ngoLogoUrl,
            position: "right",
            placement: "header",
            size: "md",
            order: 1,
            showInPDF: true,
            showInPreview: true,
        });
    }

    return {
        tenantId,
        version: (old.version ?? 0) + 1, // Version bump karo
        layout: old.layout ?? LEGACY_FORMAT_MAP[old.letterheadFormat] ?? "logo-left-name-right",

        nameConfig: {
            english: old.labName ?? old.name,
            urdu: old.labNameUrdu ?? old.nameUrdu,
            showEnglish: old.showEnglishName ?? true,
            showUrdu: (old.showUrduName && old.enableUrduSupport) ?? false,
            nameLayout: old.nameLayout ?? "side-by-side",
            englishSizePreset: old.englishSizePreset ?? "auto",
            urduSizePreset: old.urduSizePreset ?? "auto",
            englishFontSizeOverride: old.englishFontSizeOverride,
            singleEnglishAlignment: old.singleEnglishAlignment ?? old.nameConfig?.singleEnglishAlignment ?? "left",
            urduFontSizeOverride: old.urduFontSizeOverride,
            urduRenderMode: old.urduRenderMode ?? old.nameConfig?.urduRenderMode ?? "allow-wrap",
            minUrduFontSize: old.minUrduFontSize ?? old.nameConfig?.minUrduFontSize ?? 7,
        },

        tagline: old.tagline,
        contactStyle: {
            addressColor: old.addressColor ?? "#374151",
            addressSizePreset: old.addressSizePreset ?? "auto",
            addressFontSizeOverride: old.addressFontSizeOverride,
            addressBold: old.addressBold ?? false,
            addressItalic: old.addressItalic ?? false,

            contactColor: old.contactColor ?? "#374151",
            contactSizePreset: old.contactSizePreset ?? "auto",
            contactFontSizeOverride: old.contactFontSizeOverride,
            contactBold: old.contactBold ?? false,
            contactItalic: old.contactItalic ?? false,
        },
        address: old.address,
        city: old.city,
        contact: old.contact,
        email: old.email,
        themeColor: old.themeColor ?? "#1e295b",
        accentColor: old.accentColor ?? "#0f766e",

        logoSlots: logos,

        watermark: {
            enabled: old.lablogoWatermark ?? false,
            url: old.watermarkUrl,
            opacity: old.watermarkOpacity ?? 0.06,
        },

        registration: old.clinicRegNumber
            ? {
                enabled: old.showClinicReg ?? false,
                number: old.clinicRegNumber,
                showOnReport: old.showClinicRegOnReport ?? true,
                showOnInvoice: false,
                position: old.registrationPosition ?? "bottom-right",
                textColor: old.registrationTextColor ?? "#ffffff",
            }
            : undefined,

        headerStrip: old.headerStripEnabled
            ? {
                enabled: old.headerStripEnabled,
                taglineInStrip: old.taglineInStrip ?? false,
                backgroundColor: old.stripColor,
                accentColor: old.stripAccentColor,
            }
            : undefined,

        addressFormat: old.addressFormat ?? "single",

        footer: {
            note: old.footerNote,
            legalDisclaimer: old.legalDisclaimer,
            showLegalDisclaimer: old.showLegalDisclaimer ?? false,
            poweredBy: old.poweredBy,
            showPageNumber: old.showPageNumber ?? true,
            showOnInvoice: false,

            noteColor: old.footerNoteColor ?? "#6b7280",
            noteSizePreset: old.footerNoteSizePreset ?? "auto",
            noteBold: old.footerNoteBold ?? false,
            noteItalic: old.footerNoteItalic ?? true,

            addressColor: old.footerAddressColor ?? "#6b7280",
            addressSizePreset: old.footerAddressSizePreset ?? "auto",
            addressBold: old.footerAddressBold ?? false,
            addressItalic: old.footerAddressItalic ?? false,

            contactColor: old.footerContactColor ?? "#6b7280",
            contactSizePreset: old.footerContactSizePreset ?? "auto",
            contactBold: old.footerContactBold ?? false,
            contactItalic: old.footerContactItalic ?? false,

            noteFontSizeOverride: old.footerNoteFontSizeOverride,
            addressFontSizeOverride: old.footerAddressFontSizeOverride,
            contactFontSizeOverride: old.footerContactFontSizeOverride,
        },

        welfare: old.useWelfareFormat
            ? {
                enabled: true,
                ngoName: old.ngoName,
                projectText: old.projectText ?? "a project of",
                footer: {
                    enabled: old.welfareFooterEnabled ?? false,
                    showAddress: old.welfareShowAddress ?? true,
                    showContactBar: old.welfareShowContactBar ?? true,
                },
            }
            : undefined,
        spacing: {
            headerPadding: old.spacing?.headerPadding ?? 12,
            headerMarginBottom: old.spacing?.headerMarginBottom ?? 8,
            logoSpacing: old.spacing?.logoSpacing ?? 8,
            nameSpacing: old.spacing?.nameSpacing ?? 4,
            sectionSpacing: old.spacing?.sectionSpacing ?? 12,
            footerPadding: old.spacing?.footerPadding ?? 8,
            footerMarginTop: old.spacing?.footerMarginTop ?? 8,
        },
        alignment: {
            headerAlignment: old.alignment?.headerAlignment ?? "center",
            nameAlignment: old.alignment?.nameAlignment ?? "center",
            contactAlignment: old.alignment?.contactAlignment ?? "center",
            footerAlignment: old.alignment?.footerAlignment ?? "center",
        },
        reportDesigner: {
            enabled: old.reportDesigner?.enabled ?? false,
            pageMargins: {
                top: old.reportDesigner?.pageMargins?.top ?? 40,
                right: old.reportDesigner?.pageMargins?.right ?? 32,
                bottom: old.reportDesigner?.pageMargins?.bottom ?? 18,
                left: old.reportDesigner?.pageMargins?.left ?? 32,
            },
            showPageBorder: old.reportDesigner?.showPageBorder ?? true,
            borderWidth: old.reportDesigner?.borderWidth ?? 1,
            borderColor: old.reportDesigner?.borderColor ?? "#e5e7eb",
            lineSpacing: old.reportDesigner?.lineSpacing ?? 1.5,
            pageWidth: old.reportDesigner?.pageWidth ?? 794,
            pageHeight: old.reportDesigner?.pageHeight ?? 1123,
            footerOffsetY: old.reportDesigner?.footerOffsetY ?? 0,
            watermark: {
                enabled: old.reportDesigner?.watermark?.enabled ?? false,
                opacity: old.reportDesigner?.watermark?.opacity ?? 0.12,
                logoChoice: old.reportDesigner?.watermark?.logoChoice ?? "primary",
                size: old.reportDesigner?.watermark?.size ?? 220,
            },
            bodyElements: Array.isArray(old.reportDesigner?.bodyElements)
                ? old.reportDesigner.bodyElements.map((element: any) => ({
                    ...element,
                    region: element?.region ?? (element?.type === "footer" ? "footer" : "header"),
                }))
                : [],
        },
    };
}

// -----------------------------------------------------------
// DEFAULT LOGO SLOT BACK-FILL
// Ensures primary + affiliated logo slots exist when profile data is available
// Idempotent — safe to call on every load
// -----------------------------------------------------------
export function ensureDefaultLogoSlots(
    config: LetterheadConfig,
    labProfile: { logoUrl?: string; affiliationLogoUrl?: string; name?: string }
): LetterheadConfig {
    const slots = [...config.logoSlots];
    let changed = false;

    // Add primary logo if missing and available
    if (isValidLogoUrl(labProfile.logoUrl) && !slots.some((s) => s.type === "primary")) {
        slots.push({
            id: "logo_primary",
            type: "primary",
            url: labProfile.logoUrl!,
            label: labProfile.name ?? "Lab Logo",
            position: "left",
            placement: "header",
            size: "lg",
            order: 0,
            showInPDF: true,
            showInPreview: true,
        });
        changed = true;
    }

    // Add affiliated logo if missing and available
    if (isValidLogoUrl(labProfile.affiliationLogoUrl) && !slots.some((s) => s.type === "affiliated")) {
        slots.push({
            id: "logo_affiliated",
            type: "affiliated",
            url: labProfile.affiliationLogoUrl!,
            label: "Affiliated",
            position: "right",
            placement: "header",
            size: "md",
            order: 1,
            showInPDF: true,
            showInPreview: true,
        });
        changed = true;
    }

    if (!changed) return config;
    return { ...config, logoSlots: slots };
}

function looksLikeLetterheadConfig(value: any): value is Partial<LetterheadConfig> {
    return !!value && typeof value === "object" && (
        "layout" in value ||
        "nameConfig" in value ||
        "logoSlots" in value ||
        "footer" in value
    );
}

function applyLetterheadDefaults(
    config: Partial<LetterheadConfig>,
    tenantId: string
): LetterheadConfig {
    const logoSlots = Array.isArray(config.logoSlots) ? config.logoSlots : [];

    return {
        tenantId: config.tenantId ?? tenantId,
        version: config.version ?? 1,
        layout: config.layout ?? "logo-left-name-right",
        nameConfig: {
            showEnglish: true,
            showUrdu: false,
            singleEnglishAlignment: "left",
            nameLayout: "side-by-side",
            englishSizePreset: "auto",
            urduSizePreset: "auto",
            urduRenderMode: "allow-wrap",
            minUrduFontSize: 7,
            ...(config.nameConfig ?? {}),
        },
        tagline: config.tagline,
        contactStyle: {
            addressColor: "#374151",
            addressSizePreset: "auto",
            addressFontSizeOverride: undefined,
            addressBold: false,
            addressItalic: false,

            contactColor: "#374151",
            contactSizePreset: "auto",
            contactFontSizeOverride: undefined,
            contactBold: false,
            contactItalic: false,

            ...(config.contactStyle ?? {}),
        },
        address: config.address ?? "",
        city: config.city,
        contact: config.contact ?? "",
        email: config.email,
        themeColor: config.themeColor ?? "#1e295b",
        accentColor: config.accentColor ?? "#0f766e",
        logoSlots: logoSlots.map((slot, idx) => ({
            ...slot,
            placement: slot.placement ?? "header",
            order: slot.order ?? idx,
            showInPDF: slot.showInPDF ?? true,
            showInPreview: slot.showInPreview ?? true,
        })),
        watermark: config.watermark
            ? {
                enabled: config.watermark.enabled ?? false,
                url: config.watermark.url,
                opacity: config.watermark.opacity ?? 0.06,
            }
            : undefined,
        registration: config.registration
            ? {
                enabled: config.registration.enabled ?? false,
                number: config.registration.number ?? "",
                showOnReport: config.registration.showOnReport ?? true,
                showOnInvoice: config.registration.showOnInvoice ?? false,
                position: config.registration.position ?? "bottom-right",
                textColor: config.registration.textColor ?? "#ffffff",
            }
            : undefined,
        headerStrip: config.headerStrip
            ? {
                enabled: config.headerStrip.enabled ?? false,
                taglineInStrip: config.headerStrip.taglineInStrip,
                backgroundColor: config.headerStrip.backgroundColor,
                accentColor: config.headerStrip.accentColor,
                showSecondStrip: config.headerStrip.showSecondStrip,
            }
            : undefined,
        addressFormat: config.addressFormat ?? "single",
        footer: {
            note: undefined,
            legalDisclaimer: undefined,
            showLegalDisclaimer: false,
            poweredBy: undefined,
            showPageNumber: true,
            showOnInvoice: false,
            noteColor: "#6b7280",
            noteSizePreset: "auto",
            noteBold: false,
            noteItalic: true,
            addressColor: "#6b7280",
            addressSizePreset: "auto",
            addressBold: false,
            addressItalic: false,
            contactColor: "#6b7280",
            contactSizePreset: "auto",
            contactBold: false,
            contactItalic: false,
            ...(config.footer ?? {}),
        },
        welfare: config.welfare
            ? {
                enabled: config.welfare.enabled ?? false,
                ngoName: config.welfare.ngoName,
                projectText: config.welfare.projectText ?? "a project of",
                footer: {
                    enabled: config.welfare.footer?.enabled ?? true,
                    showAddress: config.welfare.footer?.showAddress ?? true,
                    showContactBar: config.welfare.footer?.showContactBar ?? true,
                },
            }
            : undefined,
        spacing: {
            headerPadding: 12,
            headerMarginBottom: 8,
            logoSpacing: 8,
            nameSpacing: 4,
            sectionSpacing: 12,
            footerPadding: 8,
            footerMarginTop: 8,
            ...(config.spacing ?? {}),
        },
        alignment: {
            headerAlignment: "center",
            nameAlignment: "center",
            contactAlignment: "center",
            footerAlignment: "center",
            ...(config.alignment ?? {}),
        },
        reportDesigner: {
            enabled: config.reportDesigner?.enabled ?? false,
            pageMargins: {
                top: 40,
                right: 32,
                bottom: 18,
                left: 32,
                ...(config.reportDesigner?.pageMargins ?? {}),
            },
            showPageBorder: config.reportDesigner?.showPageBorder ?? true,
            borderWidth: config.reportDesigner?.borderWidth ?? 1,
            borderColor: config.reportDesigner?.borderColor ?? "#e5e7eb",
            lineSpacing: config.reportDesigner?.lineSpacing ?? 1.5,
            pageWidth: config.reportDesigner?.pageWidth ?? 794,
            pageHeight: config.reportDesigner?.pageHeight ?? 1123,
            footerOffsetY: config.reportDesigner?.footerOffsetY ?? 0,
            watermark: {
                enabled: config.reportDesigner?.watermark?.enabled ?? false,
                opacity: config.reportDesigner?.watermark?.opacity ?? 0.12,
                logoChoice: config.reportDesigner?.watermark?.logoChoice ?? "primary",
                size: config.reportDesigner?.watermark?.size ?? 220,
            },
            bodyElements: Array.isArray(config.reportDesigner?.bodyElements)
                ? config.reportDesigner.bodyElements.map((element) => ({
                    ...element,
                    region: element?.region ?? (element?.type === "footer" ? "footer" : "header"),
                }))
                : [],
        },
    };
}

export function normalizeLetterheadConfig(
    source: Record<string, any> | LetterheadConfig | null | undefined,
    tenantId = "unknown"
): LetterheadConfig {
    const sourceObj = (source ?? {}) as Record<string, any>;
    const fallbackTenantId = sourceObj._id ?? tenantId;

    const rawConfig = looksLikeLetterheadConfig(sourceObj)
        ? sourceObj
        : looksLikeLetterheadConfig(sourceObj.letterheadConfig)
            ? sourceObj.letterheadConfig
            : migrateToLetterheadConfig(sourceObj, fallbackTenantId);

    const normalized = applyLetterheadDefaults(rawConfig, fallbackTenantId);
    return ensureDefaultLogoSlots(normalized, sourceObj);
}

// ============================================================
// URDU TEXT MEASUREMENT + LAYOUT-AWARE WIDTH BUDGET
// ============================================================
//
// react-pdf's built-in text layout does not reliably wrap or break shaped
// Arabic/Urdu runs at container edges, so overflowing text is clipped.
// We bypass this by measuring real shaped advance-width via fontkit and
// either shrinking to a fitting font-size or pre-splitting into lines.
//
// A safety factor on the budget covers shaping variance and
// inter-glyph kerning that advance-width alone does not capture.

// Urdu layout constants
const URDU_SINGLE_LINE_SAFETY_PX = 4;
const URDU_WRAP_SAFETY_PX = 12;
const SIDE_BY_SIDE_URDU_WIDTH_RATIO = 0.68;
const SIDE_BY_SIDE_ENGLISH_WIDTH_RATIO = 0.30;
const SIDE_BY_SIDE_URDU_BUDGET_BONUS = 24;
/**
 * Returns a safe available width for Urdu text rendering in PDF.
 * PDF renderer needs more conservative measurements than preview.
 */
export function getUrduSafeWidth(
    availableWidth: number,
    mode: "single-line" | "wrap" = "wrap",
    forPDF = true
): number {
    if (forPDF) {
        // PDF needs much more conservative width
        // Use only 70% of available width for PDF to prevent clipping
        const pdfSafetyFactor = 0.70;
        return Math.floor(availableWidth * pdfSafetyFactor);
    }

    const safety = mode === "single-line" ? 4 : 12;
    return Math.max(40, availableWidth - safety);
}

/**
 * Returns the real rendered width in points of `text` at `fontSize` in
 * NotoNaskhArabic. Falls back to a conservative character heuristic if
 * fontkit cannot load (e.g. SSR without base64 font).
 */
function measureUrduWidthRaw(text: string, fontSize: number): number {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized) return 0;

    const font = getUrduFontkitFont();
    if (!font) {
        // Fallback: use character count with empirical factor
        // Urdu characters in PDF take ~0.7 * fontSize points each
        return normalized.length * fontSize * 0.7;
    }
    try {
        const run = (font as any).layout(normalized);
        const unitsPerEm = (font as any).unitsPerEm || 1000;
        const width = (run.advanceWidth / unitsPerEm) * fontSize;
        // CRITICAL: PDF renders Urdu with additional spacing between characters
        // renders wider isolated forms — the heuristic guards against this gap.
        return width * 1.15;
    } catch {
        return normalized.length * fontSize * 0.7;
    }
}

const calibrationCache = new Map<number, number>();

export function measureUrduWidth(text: string, fontSize: number, forPDF = false): number {
    const raw = measureUrduWidthRaw(text, fontSize);
    if (raw === 0) return raw;

    // PDF needs extra safety margin due to different rendering engine
    if (forPDF) {
        // Keep PDF fitting slightly conservative to avoid RTL tail clipping.
        return raw * 1.55;
    }

    let factor = calibrationCache.get(fontSize);
    if (!factor) {
        if (fontSize <= 10) factor = 1.18;
        else if (fontSize <= 16) factor = 1.22;
        else if (fontSize <= 22) factor = 1.25;
        else factor = 1.28;
        calibrationCache.set(fontSize, factor);
    }

    return raw * factor;
}

export function measureUrduWidthForPDF(text: string, fontSize: number): number {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized) return 0;

    // PDF renders Urdu with significant extra spacing
    // Each character takes approximately 0.85 * fontSize points
    const charCount = normalized.length;
    const baseWidth = charCount * fontSize * 0.85;

    // Add padding for word spacing
    const wordCount = normalized.split(" ").length;
    const wordSpacing = (wordCount - 1) * fontSize * 0.3;

    return baseWidth + wordSpacing;
}

export function splitUrduTextForPDF(
    text: string,
    fontSize: number,
    maxWidth: number
): string[] {
    const normalized = text.trim().replace(/\s+/g, " ");
    if (!normalized) return [];

    // Check if entire text fits
    if (measureUrduWidthForPDF(normalized, fontSize) <= maxWidth) {
        return [normalized];
    }

    const words = normalized.split(" ");
    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = measureUrduWidthForPDF(testLine, fontSize);

        if (testWidth > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    return lines;
}

/**
 * Splits Urdu text into lines that fit within available width.
 * Uses aggressive width measurement for PDF safety.
 */
export function splitUrduLinesForPDF(
    text: string | undefined,
    fontSize: number,
    availableWidth: number
): string[] {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized) return [];

    const safeAvailableWidth = getUrduSafeWidth(availableWidth, "wrap", true);
    return splitUrduTextForPDF(normalized, fontSize, safeAvailableWidth);
}

/**
 * Stabilizes Urdu text for PDF rendering with Arabic Letter Mark (ALM).
 */
export function stabilizeUrduLineForRender(line: string): string {
    if (!line) return "";
    return `\u061C${line}\u061C`;
}

export type LetterheadLayoutKind =
    | "logo-left-name-right"
    | "name-center-logos-sides"
    | "logo-center-stacked";

export type LetterheadNameLayoutKind =
    | "side-by-side"
    | "urdu-top-english-bottom"
    | "english-top-urdu-bottom";

export interface UrduBudgetInput {
    /** PDF page width in points (A4=595, Letter=612). Default A4. */
    pageWidth?: number;
    /** Horizontal page margin in points. */
    pageMargin: number;
    layout: LetterheadLayoutKind;
    nameLayout: LetterheadNameLayoutKind;
    hasEnglish: boolean;
    /** Sum of widths of left-positioned header logos + gaps. 0 if none. */
    leftLogoWidth: number;
    /** Width reserved for right-side logo cluster. 0 if none. */
    rightClusterWidth: number;
    /** Whether this budget is for PDF rendering (applies extra safety). */
    forPDF?: boolean;
}

/**
 * Returns the max width (points) available to the Urdu name, derived from
 * real surrounding layout, not hardcoded constants. Applies safety factors
 * so shaping/kerning variance cannot push past the container edge.
 */
export function getUrduWidthBudget(i: UrduBudgetInput): number {
    const pageWidth = i.pageWidth ?? 595;
    const content = pageWidth - i.pageMargin * 2;
    const gaps = 16;

    const nameBlock = Math.max(
        40,
        content - i.leftLogoWidth - i.rightClusterWidth - gaps
    );

    let raw: number;
    if (i.layout === "name-center-logos-sides") {
        raw = nameBlock;
    } else if (i.nameLayout === "side-by-side" && i.hasEnglish) {
        // Urdu gets 40% of space in side-by-side (more conservative)
        raw = nameBlock * 0.40;
    } else {
        raw = nameBlock;
    }

    // For PDF, use only 65% of calculated width to prevent clipping
    const safetyFactor = i.forPDF ? 0.65 : 0.92;
    return Math.max(50, Math.floor(raw * safetyFactor));
}

/**
 * Helper to sum the rendered width of left-positioned header logos, given
 * the LogoSlot[] array and the LOGO_SIZE_MAP entry per slot.
 * Exported so layout components can compute budgets without duplicating logic.
 */
export function sumLogoSlotWidths(slots: LogoSlot[]): number {
    if (!slots.length) return 0;
    return slots.reduce((acc, s) => {
        const size = LOGO_SIZE_MAP[s.size ?? "md"]?.width ?? 64;
        return acc + size + 4; // + small gap per logo
    }, 0);
}

// ============================================================
// URDU RENDER DECISION TYPE (for consistent PDF rendering)
// ============================================================

export interface UrduRenderDecision {
    mode: "single" | "wrap";
    fontSize: number;
    lines: string[];
}

/**
 * Unified decision for Urdu rendering: fit single-line if possible, 
 * otherwise fall back to wrap. For PDF, always forces wrap mode to prevent clipping.
 */
export function decideUrduRenderForPDF(
    text: string | undefined,
    preferredFontSize: number,
    availableWidth: number,
    minFontSize: number
): UrduRenderDecision {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized) {
        return { mode: "single", fontSize: preferredFontSize, lines: [] };
    }

    // PDF always uses wrap mode for safety
    const effectiveMode: "allow-wrap" = "allow-wrap";
    
    let wrapFontSize = preferredFontSize;
    let lines = splitUrduLinesForPDF(normalized, wrapFontSize, availableWidth);
    const wrapSafeWidth = getUrduSafeWidth(availableWidth, "wrap", true);

    // Aggressively reduce font size until all lines fit
    while (
        wrapFontSize > minFontSize &&
        lines.some((l) => measureUrduWidth(l, wrapFontSize, true) > wrapSafeWidth)
    ) {
        wrapFontSize = Math.max(minFontSize, wrapFontSize - 1);
        lines = splitUrduLinesForPDF(normalized, wrapFontSize, availableWidth);
    }

    // Final safety: if still too long, do emergency truncation with ellipsis
    lines = lines.map(line => {
        if (measureUrduWidth(line, wrapFontSize, true) <= wrapSafeWidth) {
            return line;
        }
        // Emergency: truncate and add ellipsis
        let truncated = line;
        while (measureUrduWidth(truncated + "...", wrapFontSize, true) > wrapSafeWidth && truncated.length > 1) {
            truncated = truncated.slice(0, -1);
        }
        return truncated + "...";
    });

    return {
        mode: "wrap",
        fontSize: wrapFontSize,
        lines,
    };
}
