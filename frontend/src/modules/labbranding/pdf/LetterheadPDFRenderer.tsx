// ============================================================
// LetterheadPDF.tsx
// Aligned react-pdf renderer for LetterheadPreview + LetterHeadSettings
// ============================================================

import React from "react";
import { Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import {
    LetterheadConfig,
    getLogosByPosition,
    getFooterLogos,
    resolveNameFontSize,
    resolveWatermarkUrl,
    LOGO_SIZE_MAP,
    LogoSlot,
    formatAddressLines,
    ChipPosition,
    isValidLogoUrl,
    isAuthorityType,
    applyNameSizePreset,
    applyContactSizePreset,
    measureUrduWidth,
    stabilizeUrduLineForRender,
    getUrduWidthBudget,
    sumLogoSlotWidths,
} from "../utils/Letterheadconfig";

const PAGE_MARGIN_H = 30;
const DEFAULT_URDU_HEADER_FONT_SIZE = 22;
const DEFAULT_URDU_THREE_COL_FONT_SIZE = 16;
const DEFAULT_URDU_CENTER_STACKED_FONT_SIZE = 16;
const SIDE_BY_SIDE_URDU_WIDTH_RATIO = 0.68;
const SIDE_BY_SIDE_ENGLISH_WIDTH_RATIO = 0.30;
// Small bonus keeps budget just under the actual Urdu flex:1 container
// (nameBlock × 0.70) so fitUrduFontSize never accepts text wider than the slot.
const SIDE_BY_SIDE_URDU_BUDGET_BONUS = 18;
const URDU_FIT_WIDTH_SAFETY = 6;


export type UrduRenderDecision = {
    mode: "single" | "wrap";
    fontSize: number;
    lines: string[];
};

/** Pass-through: returns the full text + configured font size. */
function decideUrduRender(
    text: string | undefined,
    preferredFontSize: number,
    _availableWidth: number,
    _minFontSize: number,
    _preferMode: "fit-single-line" | "allow-wrap"
): UrduRenderDecision {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized) {
        return { mode: "single", fontSize: preferredFontSize, lines: [] };
    }
    return { mode: "single", fontSize: preferredFontSize, lines: [normalized] };
}

/**
 * Returns the largest font size <= preferredSize such that the full Urdu text
 * fits inside the available width according to the PDF measurement path.
 */
function fitUrduFontSize(
    text: string,
    preferredSize: number,
    availableWidth: number,
    minSize = 8,
): number {
    const normalized = text?.trim().replace(/\s+/g, " ") ?? "";
    if (!normalized || availableWidth <= 0) return preferredSize;
    const safeAvailableWidth = Math.max(40, availableWidth - URDU_FIT_WIDTH_SAFETY);
    for (let fs = preferredSize; fs >= minSize; fs -= 0.5) {
        if (measureUrduWidth(normalized, fs, true) <= safeAvailableWidth) return fs;
    }
    return minSize;
}

/** Thin wrapper so existing call-sites (renderUrduLines) keep working. */
function renderUrduLines(
    lines: string[],
    opts: {
        fontSize: number;
        availableWidth?: number;
        color: string;
        textAlign: "left" | "center" | "right";
        fontWeight?: "normal" | "bold";
        fontStyle?: "normal" | "italic";
        firstLineMarginTop?: number;
        lastLineMarginBottom?: number;
    }
) {
    const text = lines.join(" ").trim();
    if (!text) return null;

    // ── RTL rendering fix ────────────────────────────────────────────────
    // Root cause (two compounding react-pdf bugs with direction:"rtl"):
    //
    //   A) Yoga sizing — <Text direction="rtl"> ignores width:"100%" and
    //      sizes itself to its intrinsic shaped-advance width only.
    //
    //   B) PDF clip — the PDF renderer clips glyph ink at the element's
    //      content-box left edge (x = 0 of the advance region). Urdu
    //      final-form glyphs (ب ی ر ن …) have ink that extends leftward
    //      beyond the advance cursor, so that ink is cut off.
    //      paddingLeft cannot rescue this: the PDF clip is at content-box,
    //      not padding-box.
    //
    // Fix: remove direction:"rtl" from the style entirely.
    //   • Yoga now respects width:"100%" → element gets full container width.
    //   • The PDF renderer clips at a wide boundary → glyph tails never
    //     approach x = 0.
    //   • Correct Urdu ordering is hinted with Arabic Letter Mark (U+061C)
    //     through stabilizeUrduLineForRender(), which keeps the bidi hint
    //     lightweight and separate from layout sizing.
    //
    // The outer <View width:"100%"> is an extra guard: ensures percentage
    // width resolves off a properly-sized flex slot even in edge layouts.
    // ────────────────────────────────────────────────────────────────────
    const fittedSize = opts.availableWidth != null
        ? fitUrduFontSize(text, opts.fontSize, opts.availableWidth)
        : opts.fontSize;
    const stabilizedText = stabilizeUrduLineForRender(text);

    return (
        <View style={{ width: "100%" }}>
            <Text
                style={{
                    width: "100%",
                    fontFamily: "NotoNaskhArabic",
                    fontSize: fittedSize,
                    color: opts.color,
                    textAlign: opts.textAlign,
                    // NO direction:"rtl" — see comment above
                    fontWeight: opts.fontWeight ?? "normal",
                    fontStyle: opts.fontStyle ?? "normal",
                    marginTop: opts.firstLineMarginTop ?? 0,
                    marginBottom: opts.lastLineMarginBottom ?? 0,
                }}
            >
                {stabilizedText}
            </Text>
        </View>
    );
}

// -----------------------------------------------------------
// STYLES
// -----------------------------------------------------------
const S = StyleSheet.create({
    headerContainer: {
        width: "100%",
        borderBottom: "1 solid #000000",
        paddingBottom: 10,
        marginBottom: 12,
        paddingTop: 8,
    },
    headerRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        width: "100%",
    },

    nameBlock: {
        flex: 1,
        flexDirection: "column",
        gap: 4,
    },

    nameRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        width: "100%",
        marginBottom: 2,
    },

    nameEnglish: {
        fontFamily: "LiberationSans",
        fontWeight: "bold",
        textAlign: "left",
        paddingRight: 10,
    },

    nameUrdu: {
        fontFamily: "NotoNaskhArabic",
        textAlign: "right",
    },

    centerStack: {
        width: "100%",
        // NOTE: must be "stretch" (flex default) so child <Text> with
        // width:"100%" actually spans the container. With "flex-start"
        // yoga does not stretch cross-axis, so shaped Urdu Text was
        // laid out at its intrinsic content width and react-pdf clipped
        // the tail at the parent's real edge.
        alignItems: "stretch",
    },

    tagline: {
        fontFamily: "LiberationSans",
        fontSize: 9,
        fontStyle: "italic",
        marginTop: 1,
        paddingHorizontal: 4,
    },

    contactText: {
        fontFamily: "LiberationSans",
        fontSize: 9,
        color: "#111111",
        marginTop: 1,
    },

    regBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        minWidth: 64,
    },

    regText: {
        fontFamily: "LiberationSans",
        fontSize: 8,
        fontWeight: "bold",
        textAlign: "center",
    },

    rightCol: {
        alignItems: "flex-end",
        justifyContent: "flex-start",
        marginLeft: 8,
        minWidth: 70,
    },

    stripContainer: {
        marginTop: 3,
        marginBottom: 4,
    },

    stripBar: {
        paddingVertical: 3,
        alignItems: "center",
    },

    stripText: {
        fontFamily: "LiberationSans",
        color: "#ffffff",
        fontSize: 10,
        fontWeight: "bold",
        textTransform: "uppercase",
        letterSpacing: 1,
    },

    stripAccent: {
        height: 4,
    },

    threeColContainer: {
        flexDirection: "row",
        alignItems: "flex-start",
        width: "100%",
    },

    leftCol: {
        flex: 1,
        paddingRight: 12,
    },

    leftColName: {
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 4,
    },

    leftColAddress: {
        fontSize: 8,
        marginBottom: 1,
        fontFamily: "LiberationSans",
    },

    centerCol: {
        flex: 1,
        alignItems: "center",
        paddingHorizontal: 8,
    },

    rightColTraditional: {
        flex: 1,
        alignItems: "flex-end",
        marginTop: 2,
        paddingLeft: 12,
        fontFamily: "LiberationSans",
    },

    dividerLine: {
        height: 2,
        width: "100%",
        marginTop: 4,
        marginBottom: 8,
    },

    centeredHeader: {
        alignItems: "center",
        width: "100%",
    },

    titleRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        marginTop: 10,
    },

    decorLine: {
        height: 3,
        marginBottom: 2,
        borderRadius: 1,
    },

    linesBlock: {
        flex: 1,
        maxWidth: 200,
    },

    centeredName: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#1a1a1a",
        marginHorizontal: 12,
        textAlign: "center",
    },

    welfareText: {
        alignItems: "center",
        marginTop: 6,
    },

    welfareProject: {
        fontSize: 10,
        color: "#666666",
        fontStyle: "italic",
    },

    welfareNgo: {
        fontSize: 12,
        fontWeight: "bold",
        color: "#1a1a1a",
    },

    footer: {
        position: "absolute",
        bottom: 0,
        left: PAGE_MARGIN_H,
        right: PAGE_MARGIN_H,
        borderTop: "1 solid #e5e7eb",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 4,
        backgroundColor: "#ffffff",
    },

    footerDisclaimer: {
        fontSize: 6,
        color: "#ffffff",
        backgroundColor: "#000000",
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: 4,
        textTransform: "uppercase",
        fontWeight: "bold",
        marginBottom: 3,
    },

    footerNote: {
        fontSize: 8,
        color: "#666666",
        fontStyle: "normal",
        fontWeight: "normal",
        marginBottom: 2,
        textAlign: "center",
    },

    footerPoweredBy: {
        fontSize: 8,
        color: "#888888",
        marginTop: 2,
        textAlign: "center",
    },

    pageNumber: {
        position: "absolute",
        fontSize: 8,
        bottom: 8,
        right: 0,
        color: "#AAAAAA",
    },

    contactBar: {
        flexDirection: "row",
        alignItems: "center",
        width: "100%",
        paddingVertical: 4,
        marginTop: 4,
    },

    contactBarLines: {
        flex: 1,
    },

    contactBarLine: {
        height: 2,
        backgroundColor: "#ffffff",
        marginBottom: 1,
    },

    contactBarText: {
        fontSize: 9,
        color: "#ffffff",
        fontWeight: "normal",
        fontStyle: "normal",
        marginHorizontal: 10,
        textAlign: "center",
    },

    footerAddress: {
        fontSize: 9,
        color: "#1a1a1a",
        fontWeight: "normal",
        fontStyle: "normal",
        marginBottom: 4,
        textAlign: "center",
    },

    watermarkWrap: {
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: "center",
        justifyContent: "center",
    },
});

// -----------------------------------------------------------
// HELPERS
// -----------------------------------------------------------
const AUTHORITY_SIZE_MAP: Record<keyof typeof LOGO_SIZE_MAP, { width: number; height: number }> = {
    xs: { width: 36, height: 24 },
    sm: { width: 50, height: 34 },
    md: { width: 66, height: 44 },
    lg: { width: 80, height: 54 },
    xl: { width: 96, height: 64 },
};

const LOGO_SIZE_TIERS: Array<keyof typeof LOGO_SIZE_MAP> = ["xs", "sm", "md", "lg", "xl"];
function boostSingleAuthoritySize(size: keyof typeof LOGO_SIZE_MAP, count: number): keyof typeof LOGO_SIZE_MAP {
    if (count !== 1) return size;
    const idx = LOGO_SIZE_TIERS.indexOf(size);
    return idx < LOGO_SIZE_TIERS.length - 1 ? LOGO_SIZE_TIERS[idx + 1] : size;
}

const getAddressLines = (config: LetterheadConfig): string[] => {
    if (config.addressFormat === "multi") {
        return formatAddressLines(config.address, config.city);
    }
    return [`${config.address}${config.city ? `, ${config.city}` : ""}`];
};

const renderAddressLines = (
    lines: string[],
    style: Record<string, unknown>
) => (
    <View>
        {lines.map((line, idx) => (
            <Text key={`${line}-${idx}`} style={idx === 0 ? style : { ...style, marginTop: 1 }}>
                {line}
            </Text>
        ))}
    </View>
);

const renderMultilineText = (
    text: string,
    baseStyle: Record<string, unknown>
) => {
    const lines = text.split("\n");
    return (
        <View>
            {lines.map((line, idx) => (
                <Text key={`${idx}-${line}`} style={idx === 0 ? baseStyle : { ...baseStyle, marginTop: 1 }}>
                    {line.length > 0 ? line : " "}
                </Text>
            ))}
        </View>
    );
};

const sortLogoSlots = (slots: LogoSlot[]) =>
    [...slots].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

function splitAuthorityLogos(slots: LogoSlot[]) {
    return {
        authoritySlots: slots.filter((s) => isAuthorityType(s.type)),
        genericSlots: slots.filter((s) => !isAuthorityType(s.type)),
    };
}

// -----------------------------------------------------------
// WATERMARK
// -----------------------------------------------------------
export const LetterheadPDFWatermark: React.FC<{
    config: LetterheadConfig;
}> = ({ config }) => {
    if (!config.watermark?.enabled) return null;

    const src = resolveWatermarkUrl(config);
    if (!isValidLogoUrl(src)) return null;

    return (
        <View style={S.watermarkWrap} fixed>
            <Image
                src={src}
                style={{
                    width: 260,
                    opacity: config.watermark.opacity ?? 0.06,
                }}
            />
        </View>
    );
};

// -----------------------------------------------------------
// PDF Logo group
// -----------------------------------------------------------
const PDFLogoGroup: React.FC<{
    slots: LogoSlot[];
    hideLabels?: boolean;
}> = ({ slots, hideLabels = true }) => {
    const validSlots = sortLogoSlots(slots).filter((s) => isValidLogoUrl(s.url));
    if (!validSlots.length) return null;

    return (
        <View style={{ flexDirection: "row", alignItems: "flex-start", flexWrap: "wrap" }}>
            {validSlots.map((slot) => {
                const size = LOGO_SIZE_MAP[slot.size];
                return (
                    <View
                        key={slot.id}
                        style={{
                            alignItems: "center",
                            justifyContent: "center",
                            maxHeight: size.maxHeight,
                            marginRight: 6,
                        }}
                    >
                        <Image
                            src={slot.url}
                            style={{ width: size.width }}
                        />
                        {!hideLabels && slot.label ? (
                            <Text style={{ fontSize: 7, color: "#888888", marginTop: 2 }}>
                                {slot.label}
                            </Text>
                        ) : null}
                    </View>
                );
            })}
        </View>
    );
};

const PDFAuthorityLogoGrid: React.FC<{ slots: LogoSlot[] }> = ({ slots }) => {
    const validSlots = sortLogoSlots(slots)
        .filter((s) => isValidLogoUrl(s.url) && isAuthorityType(s.type))
        .slice(0, 4);
    if (!validSlots.length) return null;

    const firstRow = validSlots.slice(0, 2);
    const secondRow = validSlots.slice(2, 4);
    const totalCount = validSlots.length;
    const renderAuthorityLogo = (slot: LogoSlot) => {
        const boostedSize = boostSingleAuthoritySize(slot.size, totalCount);
        const size = AUTHORITY_SIZE_MAP[boostedSize];
        return (
            <View
                key={slot.id}
                style={{
                    width: size.width,
                    height: size.height,
                    alignItems: "center",
                    justifyContent: "center",
                    marginHorizontal: 2,
                }}
            >
                <Image src={slot.url} style={{
                    width: size.width,
                    height: size.height,
                    objectFit: "contain",
                }} />
            </View>
        );
    };

    return (
        <View style={{ alignItems: "center" }}>
            <View style={{ flexDirection: "row", justifyContent: "center" }}>
                {firstRow.map(renderAuthorityLogo)}
            </View>
            {secondRow.length > 0 ? (
                <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 3 }}>
                    {secondRow.map(renderAuthorityLogo)}
                </View>
            ) : null}
        </View>
    );
};

const PDFRightHeaderLogoCluster: React.FC<{
    genericSlots: LogoSlot[];
    authoritySlots: LogoSlot[];
}> = ({ genericSlots, authoritySlots }) => {
    const validGeneric = sortLogoSlots(genericSlots).filter((s) => isValidLogoUrl(s.url));
    const validAuthority = sortLogoSlots(authoritySlots)
        .filter((s) => isValidLogoUrl(s.url) && isAuthorityType(s.type))
        .slice(0, 4);

    const totalCount = validGeneric.length + validAuthority.length;
    if (totalCount === 0) return null;

    const authorityCount = validAuthority.length;
    const renderSizedLogo = (slot: LogoSlot) => {
        const isAuthority = isAuthorityType(slot.type);
        const size = isAuthority
            ? AUTHORITY_SIZE_MAP[boostSingleAuthoritySize(slot.size, authorityCount)]
            : { width: LOGO_SIZE_MAP[slot.size].width, height: LOGO_SIZE_MAP[slot.size].maxHeight };
        return (
            <View
                key={slot.id}
                style={{
                    width: size.width,
                    height: size.height,
                    alignItems: "center",
                    justifyContent: "center",
                    marginHorizontal: 2,
                }}
            >
                <Image src={slot.url} style={{
                    width: size.width,
                    height: size.height,
                    objectFit: "contain",
                }} />
            </View>
        );
    };

    if (totalCount <= 2) {
        return (
            <View style={{ flexDirection: "row", alignItems: "center" }}>
                {[...validGeneric, ...validAuthority].map(renderSizedLogo)}
            </View>
        );
    }

    if (validGeneric.length > 0 && validAuthority.length > 0) {
        return (
            <View style={{ alignItems: "flex-end" }}>
                <PDFLogoGroup slots={validGeneric} />
                <View style={{ flexDirection: "row", marginTop: 3 }}>
                    {validAuthority.map(renderSizedLogo)}
                </View>
            </View>
        );
    }

    if (validAuthority.length > 0) {
        return <PDFAuthorityLogoGrid slots={validAuthority} />;
    }

    return <PDFLogoGroup slots={validGeneric} />;
};

const PDFFooterLogoRow: React.FC<{ slots: LogoSlot[] }> = ({ slots }) => {
    if (!slots.length) return null;

    const left = slots.filter((s) => s.position === "left");
    const center = slots.filter((s) => s.position === "center");
    const right = slots.filter((s) => s.position === "right");
    const hasPositioned = left.length > 0 || right.length > 0;

    if (!hasPositioned) {
        return (
            <View style={{ flexDirection: "row", justifyContent: "center", marginBottom: 4 }}>
                <PDFLogoGroup
                    slots={slots}
                    hideLabels
                />
            </View>
        );
    }

    return (
        <View style={{ flexDirection: "row", width: "100%", marginBottom: 4 }}>
            <View style={{ width: "33%", alignItems: "flex-start" }}>
                {left.length > 0 ? <PDFLogoGroup slots={left} hideLabels /> : null}
            </View>
            <View style={{ width: "34%", alignItems: "center" }}>
                {center.length > 0 ? <PDFLogoGroup slots={center} hideLabels /> : null}
            </View>
            <View style={{ width: "33%", alignItems: "flex-end" }}>
                {right.length > 0 ? <PDFLogoGroup slots={right} hideLabels /> : null}
            </View>
        </View>
    );
};

// -----------------------------------------------------------
// Shared: registration chip
// -----------------------------------------------------------
const RegistrationBadge: React.FC<{
    number: string;
    bgColor: string;
    textColor?: string;
}> = ({ number, bgColor, textColor }) => (
    <View style={[S.regBadge, { backgroundColor: bgColor }]}>
        <Text style={[S.regText, { color: textColor ?? "#ffffff" }]}>
            Reg #: {number}
        </Text>
    </View>
);

// -----------------------------------------------------------
// Shared: name renderer with nameLayout parity
// -----------------------------------------------------------
const PDFNameBlock: React.FC<{
    config: LetterheadConfig;
    showAddressInHeader?: boolean;
    showContactInHeader?: boolean;
    isInvoice?: boolean;
    /**
     * Layout-derived width budget (points) available for the Urdu name.
     * If omitted, a conservative default is computed assuming A4 page
     * with no left logo and a modest right cluster.
     */
    urduBudget?: number;
}> = ({ config, showAddressInHeader = true, showContactInHeader = true, isInvoice = false, urduBudget }) => {
    const { themeColor, nameConfig, headerStrip } = config;

    const englishBase = resolveNameFontSize(nameConfig.english ?? "", false, isInvoice ? 18 : 24);

    const englishPresetSize = applyNameSizePreset(
        englishBase,
        nameConfig.englishSizePreset ?? "auto"
    );
    const enSize = nameConfig.englishFontSizeOverride ?? englishPresetSize;
    const urSize =
        nameConfig.urduFontSizeOverride ??
        (isInvoice ? 16 : DEFAULT_URDU_HEADER_FONT_SIZE);

    const showEnglish = isInvoice
        ? !!nameConfig.english
        : !!(nameConfig.showEnglish && nameConfig.english);

    const showUrdu = !isInvoice && !!(nameConfig.showUrdu && nameConfig.urdu);

    const singleEnglishAlignment = nameConfig.singleEnglishAlignment ?? "left";
    const isEnglishOnly = showEnglish && !showUrdu;

    const rawNameLayout = nameConfig.nameLayout ?? "side-by-side";
    const nameLayout =
        showEnglish && showUrdu ? rawNameLayout : "side-by-side";

    const urduRenderMode: "fit-single-line" | "allow-wrap" = "fit-single-line";
    const minUrduFontSize = urSize;

    // Layout-aware width budget. If parent passes one we use it; otherwise
    // derive a safe default from A4 minus margins and a conservative right
    // cluster allowance.
    const effectiveBudget =
        urduBudget ??
        getUrduWidthBudget({
            pageMargin: PAGE_MARGIN_H,
            layout: "logo-left-name-right",
            nameLayout,
            hasEnglish: !!(nameConfig.showEnglish && nameConfig.english),
            leftLogoWidth: 0,
            rightClusterWidth: 110,
        });

    const urduDecision = decideUrduRender(
        nameConfig.urdu,
        urSize,
        effectiveBudget,
        minUrduFontSize,
        urduRenderMode
    );

    const contactBaseSize = isInvoice ? 8 : 9.5;
    const hasAddress = !!(config.address || config.city);
    const hasContact = !!(config.contact || config.email);

    const addressLines = getAddressLines(config);

    return (
        <View style={S.nameBlock}>
            {nameLayout === "side-by-side" ? (
                showEnglish && showUrdu ? (
                    <View style={S.nameRow}>
                        <Text
                            style={[
                                S.nameEnglish,
                                {
                                    fontSize: enSize,
                                    color: nameConfig.englishNameColor ?? themeColor,
                                    fontWeight: nameConfig.englishNameBold ? "bold" : "normal",
                                    fontStyle: nameConfig.englishNameItalic ? "italic" : "normal",
                                    width: `${Math.round(SIDE_BY_SIDE_ENGLISH_WIDTH_RATIO * 100)}%`,
                                    flexShrink: 1,
                                    marginRight: 8,
                                },
                            ]}
                        >
                            {nameConfig.english}
                        </Text>

                        <View style={{ flex: 1 }}>
                            {renderUrduLines(urduDecision.lines, {
                                fontSize: urduDecision.fontSize,
                                availableWidth: effectiveBudget,
                                color: nameConfig.urduNameColor ?? themeColor,
                                textAlign: "right",
                                fontWeight: nameConfig.urduNameBold ? "bold" : "normal",
                                fontStyle: nameConfig.urduNameItalic ? "italic" : "normal",
                            })}
                        </View>
                    </View>
                ) : showUrdu ? (
                    <View>
                        {renderUrduLines(urduDecision.lines, {
                            fontSize: urduDecision.fontSize,
                            availableWidth: effectiveBudget,
                            color: nameConfig.urduNameColor ?? themeColor,
                            textAlign: "right",
                            fontWeight: nameConfig.urduNameBold ? "bold" : "normal",
                            fontStyle: nameConfig.urduNameItalic ? "italic" : "normal",
                            lastLineMarginBottom: 6,
                        })}
                    </View>
                ) : (
                    <Text
                        style={{
                            fontWeight: nameConfig.englishNameBold ? "bold" : "normal",
                            fontStyle: nameConfig.englishNameItalic ? "italic" : "normal",
                            fontSize: enSize,
                            color: nameConfig.englishNameColor ?? themeColor,
                            textAlign: isEnglishOnly ? singleEnglishAlignment : "left",
                            width: "100%",
                        }}
                    >
                        {showEnglish ? nameConfig.english ?? "" : ""}
                    </Text>
                )
            ) : nameLayout === "urdu-top-english-bottom" ? (
                <View style={S.centerStack}>
                    {showUrdu
                        ? renderUrduLines(urduDecision.lines, {
                            fontSize: urduDecision.fontSize,
                            availableWidth: effectiveBudget,
                            color: nameConfig.urduNameColor ?? themeColor,
                            textAlign: "center",
                            fontWeight: nameConfig.urduNameBold ? "bold" : "normal",
                            fontStyle: nameConfig.urduNameItalic ? "italic" : "normal",
                        })
                        : null}

                    {showEnglish ? (
                        <Text
                            style={{
                                fontWeight: nameConfig.englishNameBold ? "bold" : "normal",
                                fontStyle: nameConfig.englishNameItalic ? "italic" : "normal",
                                fontSize: enSize,
                                color: nameConfig.englishNameColor ?? themeColor,
                                textAlign: "center",
                                width: "100%",
                                marginBottom: 2,
                            }}
                        >
                            {showEnglish ? nameConfig.english ?? "" : ""}
                        </Text>
                    ) : null}
                </View>
            ) : (
                <View style={S.centerStack}>
                    {showEnglish ? (
                        <Text
                            style={{
                                fontWeight: nameConfig.englishNameBold ? "bold" : "normal",
                                fontStyle: nameConfig.englishNameItalic ? "italic" : "normal",
                                fontSize: enSize,
                                color: nameConfig.englishNameColor ?? themeColor,
                                textAlign: "center",
                                width: "100%",
                            }}
                        >
                            {nameConfig.english ?? ""}
                        </Text>
                    ) : null}

                    {showUrdu
                        ? renderUrduLines(urduDecision.lines, {
                            fontSize: urduDecision.fontSize,
                            availableWidth: effectiveBudget,
                            color: nameConfig.urduNameColor ?? themeColor,
                            textAlign: "center",
                            fontWeight: nameConfig.urduNameBold ? "bold" : "normal",
                            fontStyle: nameConfig.urduNameItalic ? "italic" : "normal",
                        })
                        : null}
                </View>
            )}

            {headerStrip?.enabled ? (
                <View style={S.stripContainer}>
                    <View
                        style={[
                            S.stripBar,
                            { backgroundColor: headerStrip.backgroundColor ?? themeColor },
                        ]}
                    >
                        <Text style={S.stripText}>
                            {headerStrip.taglineInStrip ? config.tagline ?? "IMAGING & LAB SERVICES" : ""}
                        </Text>
                    </View>
                    {headerStrip.showSecondStrip ? (
                        <View
                            style={[
                                S.stripAccent,
                                { backgroundColor: headerStrip.accentColor ?? config.accentColor },
                            ]}
                        />
                    ) : null}
                </View>
            ) : null}

            {config.tagline && !headerStrip?.taglineInStrip ? (
                <Text style={[S.tagline, { color: themeColor }]}>{config.tagline}</Text>
            ) : null}

            {showAddressInHeader && hasAddress
                ? renderAddressLines(addressLines, {
                    ...S.contactText,
                    color: config.contactStyle?.addressColor ?? "#374151",
                    fontSize:
                        config.contactStyle?.addressFontSizeOverride ??
                        applyContactSizePreset(contactBaseSize, config.contactStyle?.addressSizePreset ?? "auto"),
                    fontWeight: config.contactStyle?.addressBold ? "bold" : "normal",
                    fontStyle: config.contactStyle?.addressItalic ? "italic" : "normal",
                })
                : null}
            {showContactInHeader && hasContact ? (
                <>
                    {config.contact ? (
                        <Text
                            style={{
                                ...S.contactText,
                                color: config.contactStyle?.contactColor ?? "#374151",
                                fontSize:
                                    config.contactStyle?.contactFontSizeOverride ??
                                    applyContactSizePreset(contactBaseSize, config.contactStyle?.contactSizePreset ?? "auto"),
                                fontWeight: config.contactStyle?.contactBold ? "bold" : "normal",
                                fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
                            }}
                        >
                            {config.contact}
                        </Text>
                    ) : null}
                    {config.email ? (
                        <Text
                            style={{
                                ...S.contactText,
                                color: config.contactStyle?.contactColor ?? "#374151",
                                fontSize:
                                    config.contactStyle?.contactFontSizeOverride ??
                                    applyContactSizePreset(contactBaseSize, config.contactStyle?.contactSizePreset ?? "auto"),
                                fontWeight: config.contactStyle?.contactBold ? "bold" : "normal",
                                fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
                            }}
                        >
                            {config.email}
                        </Text>
                    ) : null}
                </>
            ) : null}


            {config.welfare?.enabled && config.welfare.ngoName ? (
                <View style={S.welfareText}>
                    {config.welfare.projectText ? (
                        <Text style={S.welfareProject}>{config.welfare.projectText}</Text>
                    ) : null}
                    <Text style={S.welfareNgo}>{config.welfare.ngoName}</Text>
                </View>
            ) : null}
        </View>
    );
};

// -----------------------------------------------------------
// Layout: logo-left-name-right
// -----------------------------------------------------------
const LeftNameRight: React.FC<{
    config: LetterheadConfig;
    isInvoice: boolean;
}> = ({ config, isInvoice }) => {
    const { accentColor, registration, welfare } = config;

    const leftSlots = getLogosByPosition(config.logoSlots, "left", true);
    const rightSlots = isInvoice
        ? getLogosByPosition(config.logoSlots, "right", true).filter((s) => s.type === "primary")
        : getLogosByPosition(config.logoSlots, "right", true);
    const { genericSlots: leftGeneric, authoritySlots: leftAuthority } = splitAuthorityLogos(leftSlots);
    const { genericSlots: rightGeneric, authoritySlots: rightAuthority } = splitAuthorityLogos(rightSlots);
    const allHeaderAuthority = [...leftAuthority, ...rightAuthority];

    const showReg = !isInvoice && registration?.enabled && registration.showOnReport;

    // Layout-aware Urdu width budget for the name block. Derived from real
    // left logo widths and a conservative right cluster allowance (the right
    // cluster has maxWidth: "30%" so we cap its contribution at ~30% of A4
    // content width ≈ 160pt; if empty, 0).
    const hasRightCluster = rightGeneric.length > 0 || allHeaderAuthority.length > 0;
    const chipPosition = registration?.position ?? "top-right";
    const showInlineChip = showReg && chipPosition === "inline" && hasRightCluster;
    const showTopRightChip = showReg && chipPosition === "top-right";
    const showBottomRightChip = showReg && chipPosition === "bottom-right";

    const showAddressInHeader = !welfare?.enabled || !welfare?.footer?.showAddress;
    const showContactInHeader = !welfare?.enabled || !welfare?.footer?.showContactBar;

    const leftLogoWidth = sumLogoSlotWidths(leftGeneric) + (leftGeneric.length > 0 ? 10 : 0);
    // Calculate right cluster width based on actual logo sizes
    let rightClusterWidth = 0;
    if (hasRightCluster) {
        // Sum widths of rightGeneric logos
        const genericWidth = rightGeneric.reduce((sum, slot) => sum + LOGO_SIZE_MAP[slot.size].width, 0);
        // Authority logos use AUTHORITY_SIZE_MAP
        const authorityWidth = allHeaderAuthority.reduce((sum, slot) => sum + AUTHORITY_SIZE_MAP[slot.size].width, 0);
        rightClusterWidth = genericWidth + authorityWidth + (rightGeneric.length + allHeaderAuthority.length) * 6; // margins
        // Cap at 30% of page content width (A4 content width ~535, so max ~160)
        rightClusterWidth = Math.min(160, rightClusterWidth);
    }

    const showEnglish =
        !!(config.nameConfig.showEnglish && config.nameConfig.english);
    const showUrdu =
        !isInvoice && !!(config.nameConfig.showUrdu && config.nameConfig.urdu);

    const rawNameLayout = config.nameConfig.nameLayout ?? "side-by-side";
    const nameLayout =
        showEnglish && showUrdu ? rawNameLayout : "side-by-side";
    const contentWidth = 595 - PAGE_MARGIN_H * 2;
    const nameBlockWidth = Math.max(
        40,
        contentWidth - leftLogoWidth - rightClusterWidth - 16
    );
    const urduBudget =
        nameLayout === "side-by-side" && showEnglish
            ? Math.max(
                100,
                Math.floor(nameBlockWidth * SIDE_BY_SIDE_URDU_WIDTH_RATIO) +
                SIDE_BY_SIDE_URDU_BUDGET_BONUS
            )
            : getUrduWidthBudget({
                pageMargin: PAGE_MARGIN_H,
                layout: "logo-left-name-right",
                nameLayout,
                hasEnglish: !!(config.nameConfig.showEnglish && config.nameConfig.english),
                leftLogoWidth,
                rightClusterWidth,
            });

    return (
        <View style={{ flexDirection: "column" }}>
            <View style={[S.headerRow, { position: "relative" }]}>
                {leftGeneric.length > 0 ? (
                    <View style={{ marginRight: 10 }}>
                        <PDFLogoGroup slots={leftGeneric} />
                    </View>
                ) : null}

                <PDFNameBlock
                    config={config}
                    showAddressInHeader={showAddressInHeader}
                    showContactInHeader={showContactInHeader}
                    isInvoice={isInvoice}
                    urduBudget={urduBudget}
                />

                {hasRightCluster ? (
                    <View
                        style={{
                            // borderLeft: "1 solid #d1d5db",
                            paddingLeft: 8,
                            alignItems: "flex-end",
                            maxWidth: "30%",
                            flexShrink: 0,
                        }}
                    >
                        {(rightGeneric.length > 0 || allHeaderAuthority.length > 0) ? (
                            <PDFRightHeaderLogoCluster
                                genericSlots={rightGeneric}
                                authoritySlots={allHeaderAuthority}
                            />
                        ) : null}

                        {showInlineChip ? (
                            <View style={{ marginTop: 6 }}>
                                <RegistrationBadge
                                    number={registration!.number}
                                    bgColor={accentColor}
                                    textColor={registration?.textColor}
                                />
                            </View>
                        ) : null}
                    </View>
                ) : null}
                {showTopRightChip ? (
                    <View style={{ position: "absolute", right: 0, top: 0 }}>
                        <RegistrationBadge
                            number={registration!.number}
                            bgColor={accentColor}
                            textColor={registration?.textColor}
                        />
                    </View>
                ) : null}
            </View>

            {showBottomRightChip ? (
                <View
                    style={{
                        flexDirection: "row",
                        justifyContent: "flex-end",
                        marginTop: -10,
                    }}
                >
                    <RegistrationBadge
                        number={registration!.number}
                        bgColor={accentColor}
                        textColor={registration?.textColor}
                    />
                </View>
            ) : null}
        </View>
    );
};

// -----------------------------------------------------------
// Layout: three-column / traditional
// -----------------------------------------------------------
const ThreeColumn: React.FC<{
    config: LetterheadConfig;
    isInvoice: boolean;
}> = ({ config, isInvoice }) => {
    const { themeColor, accentColor, registration, welfare } = config;

    const leftSlots = getLogosByPosition(config.logoSlots, "left", true);
    const centerSlots = getLogosByPosition(config.logoSlots, "center", true);
    const rightSlots = getLogosByPosition(config.logoSlots, "right", true);

    const { genericSlots: leftGeneric, authoritySlots: leftAuthority } = splitAuthorityLogos(leftSlots);
    const { genericSlots: centerGeneric, authoritySlots: centerAuthority } = splitAuthorityLogos(centerSlots);
    const { genericSlots: rightGeneric, authoritySlots: rightAuthority } = splitAuthorityLogos(rightSlots);
    const allHeaderAuthority = [...leftAuthority, ...centerAuthority, ...rightAuthority];

    const showReg = !isInvoice && registration?.enabled && registration.showOnReport;
    const addressLines = getAddressLines(config);
    const contactBaseSize = isInvoice ? 8 : 9.5;

    const englishBase = resolveNameFontSize(config.nameConfig.english ?? "", false, 20);
    const englishPresetSize = applyNameSizePreset(
        englishBase,
        config.nameConfig.englishSizePreset ?? "auto"
    );
    const enSize = config.nameConfig.englishFontSizeOverride ?? englishPresetSize;

    const showAddressInHeader = !welfare?.enabled || !welfare?.footer?.showAddress;
    const showContactInHeader = !welfare?.enabled || !welfare?.footer?.showContactBar;
    const renderThreeColumnTitle = () => {
        const showEnglish = !!(config.nameConfig.showEnglish && config.nameConfig.english);
        const showUrdu = !isInvoice && !!(config.nameConfig.showUrdu && config.nameConfig.urdu);

        const rawNameLayout = config.nameConfig.nameLayout ?? "side-by-side";
        const nameLayout =
            showEnglish && showUrdu ? rawNameLayout : "side-by-side";

        const urSize =
            config.nameConfig.urduFontSizeOverride ??
            DEFAULT_URDU_THREE_COL_FONT_SIZE;
        const urduRenderMode: "fit-single-line" | "allow-wrap" = "fit-single-line";
        const minUrduFontSize = urSize;

        // In the PDF three-column layout the title is rendered in `leftCol`,
        // not in the visual center column. Budget against the real left column
        // width, otherwise Urdu is measured too optimistically and gets clipped.
        const contentWidth = 595 - PAGE_MARGIN_H * 2;
        // More accurate left column width: flex factor 1 out of total flex 2.8
        const leftColFlexRatio = 1 / 2.8; // ~0.357
        let leftColWidth = contentWidth * leftColFlexRatio;
        // Subtract known paddings: leftCol has paddingRight:12, plus some margin
        leftColWidth = leftColWidth - 12 - 4; // 4px extra safety
        const rawThreeColBudget =
            nameLayout === "side-by-side" && showEnglish
                ? (leftColWidth * SIDE_BY_SIDE_URDU_WIDTH_RATIO) + SIDE_BY_SIDE_URDU_BUDGET_BONUS
                : leftColWidth;
        const threeColBudget = Math.max(96, Math.floor(rawThreeColBudget));

        const urduDecision = decideUrduRender(
            config.nameConfig.urdu,
            urSize,
            threeColBudget,
            minUrduFontSize,
            urduRenderMode
        );
        const renderTraditionalUrduLines = (withTopMargin: boolean) =>
            renderUrduLines(urduDecision.lines, {
                fontSize: urduDecision.fontSize,
                availableWidth: threeColBudget,
                color: config.nameConfig.urduNameColor ?? themeColor,
                textAlign: "right",
                fontWeight: config.nameConfig.urduNameBold ? "bold" : "normal",
                fontStyle: config.nameConfig.urduNameItalic ? "italic" : "normal",
                firstLineMarginTop: withTopMargin ? 2 : 0,
            });

        // --- Side‑by‑side layout (English left, Urdu right) ---
        if (nameLayout === "side-by-side") {
            return (
                <View style={{ flexDirection: "row", alignItems: "flex-start", width: "100%" }}>
                    {showEnglish && (
                        <View style={{ flex: 2, marginRight: 8 }}>
                            <Text
                                style={{
                                    fontSize: enSize,
                                    color: config.nameConfig.englishNameColor ?? themeColor,
                                    fontWeight: config.nameConfig.englishNameBold ? "bold" : "normal",
                                    fontStyle: config.nameConfig.englishNameItalic ? "italic" : "normal",
                                    textAlign: "left",
                                }}
                            >
                                {config.nameConfig.english}
                            </Text>
                        </View>
                    )}
                    {showUrdu && (
                        <View style={{ flex: 3 }}>
                            {renderTraditionalUrduLines(false)}
                        </View>
                    )}
                </View>
            );
        }

        // --- Stacked layouts (Urdu top, English bottom / English top, Urdu bottom) ---

        if (nameLayout === "urdu-top-english-bottom") {
            return (
                <View>
                    {showUrdu ? renderTraditionalUrduLines(true) : null}

                    {showEnglish ? (
                        <Text
                            style={[
                                S.leftColName,
                                {
                                    color: config.nameConfig.englishNameColor ?? themeColor,
                                    fontSize: enSize,
                                    fontWeight: config.nameConfig.englishNameBold ? "bold" : "normal",
                                    fontStyle: config.nameConfig.englishNameItalic ? "italic" : "normal",
                                },
                            ]}
                        >
                            {config.nameConfig.english}
                        </Text>
                    ) : null}
                </View>
            );
        }

        if (nameLayout === "english-top-urdu-bottom") {
            return (
                <View>
                    {showEnglish ? (
                        <Text
                            style={[
                                S.leftColName,
                                {
                                    color: config.nameConfig.englishNameColor ?? themeColor,
                                    fontSize: enSize,
                                    fontWeight: config.nameConfig.englishNameBold ? "bold" : "normal",
                                    fontStyle: config.nameConfig.englishNameItalic ? "italic" : "normal",
                                },
                            ]}
                        >
                            {config.nameConfig.english}
                        </Text>
                    ) : null}

                    {showUrdu ? renderTraditionalUrduLines(false) : null}
                </View>
            );
        }

        return (
            <View>
                {showEnglish ? (
                    <Text
                        style={[
                            S.leftColName,
                            {
                                color: config.nameConfig.englishNameColor ?? themeColor,
                                fontSize: enSize,
                                fontWeight: config.nameConfig.englishNameBold ? "bold" : "normal",
                                fontStyle: config.nameConfig.englishNameItalic ? "italic" : "normal",
                            },
                        ]}
                    >
                        {config.nameConfig.english}
                    </Text>
                ) : null}

                {showUrdu ? renderTraditionalUrduLines(true) : null}
            </View>
        );
    };

    return (
        <View>
            <View style={S.threeColContainer}>
                <View style={S.leftCol}>
                    {renderThreeColumnTitle()}

                    {showAddressInHeader && renderAddressLines(addressLines, {
                        ...S.leftColAddress,
                        color: config.contactStyle?.addressColor ?? "#374151",
                        fontSize:
                            config.contactStyle?.addressFontSizeOverride ??
                            applyContactSizePreset(contactBaseSize, config.contactStyle?.addressSizePreset ?? "auto"),
                        fontWeight: config.contactStyle?.addressBold ? "bold" : "normal",
                        fontStyle: config.contactStyle?.addressItalic ? "italic" : "normal",
                    })}
                    {showContactInHeader && (
                        <View style={{ marginTop: 2 }}>
                            {config.contact && (
                                <Text
                                    style={{
                                        ...S.leftColAddress,
                                        color: config.contactStyle?.contactColor ?? "#374151",
                                        fontSize:
                                            config.contactStyle?.contactFontSizeOverride ??
                                            applyContactSizePreset(contactBaseSize, config.contactStyle?.contactSizePreset ?? "auto"),
                                        fontWeight: config.contactStyle?.contactBold ? "bold" : "normal",
                                        fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
                                    }}
                                >
                                    {config.contact}
                                </Text>
                            )}
                            {config.email && (
                                <Text
                                    style={{
                                        ...S.leftColAddress,
                                        color: config.contactStyle?.contactColor ?? "#374151",
                                        fontSize:
                                            config.contactStyle?.contactFontSizeOverride ??
                                            applyContactSizePreset(contactBaseSize, config.contactStyle?.contactSizePreset ?? "auto"),
                                        fontWeight: config.contactStyle?.contactBold ? "bold" : "normal",
                                        fontStyle: config.contactStyle?.contactItalic ? "italic" : "normal",
                                        marginTop: config.contact ? 1 : 0,
                                    }}
                                >
                                    {config.email}
                                </Text>
                            )}
                        </View>
                    )}
                    {config.welfare?.enabled && config.welfare.ngoName ? (
                        <View style={S.welfareText}>
                            {config.welfare.projectText ? (
                                <Text style={S.welfareProject}>{config.welfare.projectText}</Text>
                            ) : null}
                            <Text style={S.welfareNgo}>{config.welfare.ngoName}</Text>
                        </View>
                    ) : null}
                </View>

                <View style={S.centerCol}>
                    {centerGeneric.length > 0 ? (
                        <PDFLogoGroup slots={centerGeneric} hideLabels />
                    ) : leftGeneric.length > 0 ? (
                        <PDFLogoGroup slots={leftGeneric.slice(0, 1)} hideLabels />
                    ) : null}

                    {config.tagline ? (
                        <View style={{ width: 240 }}>
                            <Text style={[S.tagline, { color: themeColor, textAlign: "center" }]} wrap={false}>
                                {config.tagline}
                            </Text>
                        </View>
                    ) : null}
                </View>

                <View style={S.rightColTraditional}>
                    <PDFRightHeaderLogoCluster
                        genericSlots={rightGeneric}
                        authoritySlots={allHeaderAuthority}
                    />

                    {showReg ? (
                        <View style={{ marginTop: 6 }}>
                            <RegistrationBadge
                                number={registration!.number}
                                bgColor={accentColor}
                                textColor={registration?.textColor}
                            />
                        </View>
                    ) : null}
                </View>
            </View>

            <View style={[S.dividerLine, { backgroundColor: themeColor }]} />
        </View>
    );
};

// -----------------------------------------------------------
// Layout: welfare / centered
// -----------------------------------------------------------
const CenterStacked: React.FC<{ config: LetterheadConfig; isInvoice: boolean }> = ({ config, isInvoice }) => {
    const { themeColor, accentColor, welfare } = config;
    const showEnglish = config.nameConfig.showEnglish && !!config.nameConfig.english;
    const showUrdu = !isInvoice && config.nameConfig.showUrdu && !!config.nameConfig.urdu;

    // English name styling (size, color, bold, italic)
    const englishBase = resolveNameFontSize(config.nameConfig.english ?? "", false, 16);
    const englishPresetSize = applyNameSizePreset(englishBase, config.nameConfig.englishSizePreset ?? "auto");
    const enSize = config.nameConfig.englishFontSizeOverride ?? englishPresetSize;
    const enColor = config.nameConfig.englishNameColor ?? themeColor;
    const enFontWeight = config.nameConfig.englishNameBold ? "bold" : "normal";
    const enFontStyle = config.nameConfig.englishNameItalic ? "italic" : "normal";

    // Urdu name styling (size, color, bold, italic) – already uses settings
    const urSize =
        config.nameConfig.urduFontSizeOverride ??
        DEFAULT_URDU_CENTER_STACKED_FONT_SIZE;
    const urColor = config.nameConfig.urduNameColor ?? themeColor;
    const urFontWeight = config.nameConfig.urduNameBold ? "bold" : "normal";
    const urFontStyle = config.nameConfig.urduNameItalic ? "italic" : "normal";
    const urduRenderMode: "fit-single-line" | "allow-wrap" = "fit-single-line";
    const minUrduFontSize = urSize;

    // Width budget for Urdu (full width, no side logos)
    const centeredBudget = getUrduWidthBudget({
        pageMargin: PAGE_MARGIN_H,
        layout: "logo-center-stacked",
        nameLayout: "english-top-urdu-bottom",
        hasEnglish: showEnglish,
        leftLogoWidth: 0,
        rightClusterWidth: 0,
    });

    const urduDecision = decideUrduRender(
        config.nameConfig.urdu,
        urSize,
        centeredBudget,
        minUrduFontSize,
        urduRenderMode
    );

    // Name layout switching
    const nameLayout = config.nameConfig.nameLayout ?? "english-top-urdu-bottom";
    const isUrduTop = nameLayout === "urdu-top-english-bottom";
    const stackedUrduTop = isUrduTop && showUrdu;

    // Top row name (with lines)
    const topName = isUrduTop ? (
        showEnglish ? (
            <Text
                style={{
                    fontSize: enSize,
                    color: enColor,
                    fontWeight: enFontWeight,
                    fontStyle: enFontStyle,
                    textAlign: "center",
                    marginTop: 2,
                }}
            >
                {config.nameConfig.english}
            </Text>
        ) : null
    ) : (
        showEnglish ? (
            <Text style={{ fontSize: enSize, color: enColor, fontWeight: enFontWeight, fontStyle: enFontStyle, textAlign: "center" }}>
                {config.nameConfig.english}
            </Text>
        ) : null
    );
    // Bottom row name
    const bottomName = isUrduTop ? null : (
        showUrdu ? (
            renderUrduLines(urduDecision.lines, {
                fontSize: urduDecision.fontSize,
                availableWidth: centeredBudget,
                color: urColor,
                textAlign: "center",
                fontWeight: urFontWeight,
                fontStyle: urFontStyle,
                firstLineMarginTop: 4,
            })
        ) : null
    );

    // All logos (primary + others)
    const allPDFSlots = [
        ...getLogosByPosition(config.logoSlots, "left", true),
        ...getLogosByPosition(config.logoSlots, "center", true),
        ...getLogosByPosition(config.logoSlots, "right", true),
    ].filter((s) => isValidLogoUrl(s.url));
    const primaryLogo = allPDFSlots.find((s) => s.type === "primary") ?? allPDFSlots[0];
    const otherSlots = isInvoice ? [] : allPDFSlots.filter((s) => s.id !== primaryLogo?.id);
    const { genericSlots: otherGeneric, authoritySlots } = splitAuthorityLogos(otherSlots);

    const showReg = !isInvoice && config.registration?.enabled && config.registration.showOnReport;
    const chipPos: ChipPosition = config.registration?.position ?? "bottom-right";

    return (
        <View style={S.centeredHeader}>
            {primaryLogo && (
                <Image
                    src={primaryLogo.url}
                    style={{ width: LOGO_SIZE_MAP[primaryLogo.size].width, maxHeight: LOGO_SIZE_MAP[primaryLogo.size].maxHeight }}
                />
            )}

            {(otherGeneric.length > 0 || authoritySlots.length > 0) && (
                <View style={{ position: "absolute", right: 0, top: 0 }}>
                    <PDFRightHeaderLogoCluster genericSlots={otherGeneric} authoritySlots={authoritySlots} />
                </View>
            )}

            {stackedUrduTop ? (
                <View style={[S.centerStack, { marginTop: 10 }]}>
                    {renderUrduLines(urduDecision.lines, {
                        fontSize: urduDecision.fontSize,
                        availableWidth: centeredBudget,
                        color: urColor,
                        textAlign: "center",
                        fontWeight: urFontWeight,
                        fontStyle: urFontStyle,
                    })}
                </View>
            ) : null}

            {/* Dynamic lines + name row */}
            <View style={{ flexDirection: "row", alignItems: "center", width: "100%", marginTop: stackedUrduTop ? 4 : 10 }}>
                {/* Left lines – takes remaining space */}
                <View style={{ flex: 1, flexDirection: "column" }}>
                    {[0, 1, 2].map((i) => (
                        <View key={i} style={{ height: 3, marginBottom: 2, backgroundColor: themeColor }} />
                    ))}
                </View>

                {/* Name container – natural width */}
                <View style={{ flex: 1, marginHorizontal: 12, alignItems: "center" }}>
                    {topName}
                </View>

                {/* Right lines – takes remaining space, with registration badge */}
                <View style={{ flex: 1, flexDirection: "column" }}>
                    {[0, 1, 2].map((i) => (
                        <View key={i} style={{ height: 3, marginBottom: 2, backgroundColor: themeColor }} />
                    ))}
                </View>
            </View>

            {/* Registration badge – placed outside the flex row, above the lines */}
            {showReg && chipPos !== "inline" && (
                <View style={[S.regBadge, { backgroundColor: accentColor, alignSelf: "flex-end", marginTop: -28, marginBottom: 4 }]}>
                    <Text style={[S.regText, { color: config.registration?.textColor ?? "#ffffff" }]}>
                        Reg #: {config.registration!.number}
                    </Text>
                </View>
            )}

            {/* Bottom name + NGO section */}
            <View style={{ width: "100%", marginTop: 8 }}>
                {bottomName}
                {welfare?.enabled && welfare.ngoName && (
                    <View style={{ alignItems: "center", marginTop: 6 }}>
                        <Text style={S.welfareProject}>{welfare.projectText ?? "a project of"}</Text>
                        <Text style={S.welfareNgo}>{welfare.ngoName}</Text>
                    </View>
                )}
            </View>
        </View>
    );
};

// -----------------------------------------------------------
// EXPORTED: LetterheadPDFHeader
// -----------------------------------------------------------
export const LetterheadPDFHeader: React.FC<{
    config: LetterheadConfig;
    isInvoice?: boolean;
}> = ({ config, isInvoice = false }) => {
    const { layout } = config;

    if (layout === "name-center-logos-sides" || layout === "split-three-col") {
        return (
            <View style={S.headerContainer} fixed>
                <ThreeColumn config={config} isInvoice={isInvoice} />
            </View>
        );
    }

    if (layout === "logo-center-stacked") {
        return (
            <View style={S.headerContainer} fixed>
                <CenterStacked config={config} isInvoice={isInvoice} />
            </View>
        );
    }

    return (
        <View style={S.headerContainer} fixed>
            <LeftNameRight config={config} isInvoice={isInvoice} />
        </View>
    );
};

// -----------------------------------------------------------
// EXPORTED: LetterheadPDFFooter
// -----------------------------------------------------------
export const LetterheadPDFFooter: React.FC<{
    config: LetterheadConfig;
    isInvoice?: boolean;
}> = ({ config, isInvoice = false }) => {
    const { themeColor, footer, welfare } = config;

    const showDisclaimer =
        !isInvoice && footer.showLegalDisclaimer && !!footer.legalDisclaimer;

    const showInvoiceFooterContent = isInvoice ? footer.showOnInvoice : true;
    const showNote = showInvoiceFooterContent && !!footer.note;
    const showPoweredBy = showInvoiceFooterContent && !!footer.poweredBy;
    const showPageNo = footer.showPageNumber;

    const footerLogos = getFooterLogos(config.logoSlots, true).filter((s) =>
        isValidLogoUrl(s.url)
    );

    const footerNoteSize =
        footer.noteFontSizeOverride ??
        applyContactSizePreset(isInvoice ? 8 : 10, footer.noteSizePreset ?? "auto");

    const footerAddressSize =
        config.contactStyle?.addressFontSizeOverride ??
        footer.addressFontSizeOverride ??
        applyContactSizePreset(
            isInvoice ? 9 : 12,
            config.contactStyle?.addressSizePreset ??
            footer.addressSizePreset ??
            "auto"
        );

    const footerContactSize =
        config.contactStyle?.contactFontSizeOverride ??
        footer.contactFontSizeOverride ??
        applyContactSizePreset(
            isInvoice ? 9 : 12,
            config.contactStyle?.contactSizePreset ??
            footer.contactSizePreset ??
            "auto"
        );

    const footerNoteColor = footer.noteColor ?? "#6b7280";
    const footerAddressColor =
        config.contactStyle?.addressColor ??
        footer.addressColor ??
        "#374151";
    const footerContactColor =
        config.contactStyle?.contactColor ??
        footer.contactColor ??
        "#374151";


    const footerAddressLines = getAddressLines(config);

    const showNGOFooter =
        welfare?.enabled === true &&
        (welfare?.footer?.showAddress || welfare?.footer?.showContactBar);

    const isWelfareLayout = config.layout === "logo-center-stacked";

    return (
        <View style={S.footer} fixed>

            {showDisclaimer ? (
                <Text style={S.footerDisclaimer}>
                    {footer.legalDisclaimer!.toUpperCase()}
                </Text>
            ) : null}

            {showNote ? (
                <View style={{ marginBottom: 2 }}>
                    {renderMultilineText(footer.note!, {
                        ...S.footerNote,
                        fontSize: footerNoteSize,
                        color: footerNoteColor,
                        fontWeight: footer.noteBold ? "bold" : "normal",
                        fontStyle: footer.noteItalic ? "italic" : "normal",
                    })}
                </View>
            ) : null}

            {showNGOFooter ? (
                isWelfareLayout ? (
                    <>
                        {welfare?.footer?.showAddress
                            ? renderAddressLines(footerAddressLines, {
                                ...S.footerAddress,
                                fontSize: footerAddressSize,
                                color: footerAddressColor,
                                fontWeight: (config.contactStyle?.addressBold) ? "bold" : "normal",
                                fontStyle: (config.contactStyle?.addressItalic) ? "italic" : "normal",
                            })
                            : null}

                        {welfare?.footer?.showContactBar ? (
                            <View style={[S.contactBar, { backgroundColor: themeColor }]}>
                                <View style={S.contactBarLines}>
                                    {[0, 1, 2].map((i) => (
                                        <View key={i} style={S.contactBarLine} />
                                    ))}
                                </View>

                                <Text
                                    style={[
                                        S.contactBarText,
                                        {
                                            fontSize: footerContactSize,
                                            color: "#ffffff",
                                            fontWeight: (config.contactStyle?.contactBold) ? 600 : 400,
                                            fontStyle: (config.contactStyle?.contactItalic) ? "italic" : "normal",
                                        },
                                    ]}
                                >
                                    Ph: {config.contact}
                                    {config.email ? `   Email: ${config.email}` : ""}
                                </Text>

                                <View style={S.contactBarLines}>
                                    {[0, 1, 2].map((i) => (
                                        <View key={i} style={S.contactBarLine} />
                                    ))}
                                </View>
                            </View>
                        ) : null}
                    </>
                ) : (
                    <>
                        {welfare?.footer?.showAddress
                            ? (
                                <Text
                                    style={{
                                        textAlign: "center",
                                        fontSize: footerAddressSize,
                                        color: footerAddressColor,
                                        fontWeight: (config.contactStyle?.addressBold) ? "bold" : "normal",
                                        fontStyle: (config.contactStyle?.addressItalic) ? "italic" : "normal",
                                        marginBottom: 2,
                                    }}
                                >
                                    {config.address}
                                    {config.city ? `, ${config.city}` : ""}
                                </Text>
                            )
                            : null}

                        {welfare?.footer?.showContactBar ? (
                            <Text
                                style={{
                                    textAlign: "center",
                                    fontSize: footerContactSize,
                                    color: footerContactColor,
                                    fontWeight: (config.contactStyle?.contactBold) ? "bold" : "normal",
                                    fontStyle: (config.contactStyle?.contactItalic) ? "italic" : "normal",
                                    marginTop: 1,
                                }}
                            >
                                {config.contact}
                                {config.email ? ` • ${config.email}` : ""}
                            </Text>
                        ) : null}
                    </>
                )
            ) : null}

            {showPoweredBy ? (
                <Text style={S.footerPoweredBy}>Powered by: {footer.poweredBy}</Text>
            ) : null}

            {showPageNo ? (
                <Text
                    style={S.pageNumber}
                    render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
                    fixed
                />
            ) : null}
        </View>
    );
};

export default {
    Header: LetterheadPDFHeader,
    Footer: LetterheadPDFFooter,
    Watermark: LetterheadPDFWatermark,
};
