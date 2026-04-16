/**
 * CultureReportSection.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * @react-pdf/renderer — Culture & Sensitivity professional report layout.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { View, Text, StyleSheet } from "@react-pdf/renderer";

// ─── Types ────────────────────────────────────────────────────────────────────

type SIR = "S" | "I" | "R";

interface AntibioticResult {
    name: string;
    category?: string;
    brandName?: string;
    route?: string;
    result: SIR;
    zone?: number | string;
    mic?: string;
}

interface CultureOrganism {
    name: string;
    colonyCount?: string;
    gramStain?: string;
    antibiotics: AntibioticResult[];
}

interface CultureData {
    specimenType: string;
    noGrowth: boolean;
    incubationHours: number;
    // ✅ Add these new fields
    incubationCondition?: "aerobic" | "anaerobic" | "both" | "";
    temperature?: number;
    gramStainPreliminary?: string;
    organisms: CultureOrganism[];
    remarks?: string;
}

// Colum Spliter

function pairAntibiotics(list: AntibioticResult[]) {
    const rows = []
    for (let i = 0; i < list.length; i += 2) {
        rows.push(list.slice(i, i + 2))
    }
    return rows
}
// ─── Design tokens ────────────────────────────────────────────────────────────

const C = {
    navy: "#334155",
    navyLight: "#1e293b",
    teal: "#0f766e",
    green: "#15803d",
    greenBg: "#f0fdf4",
    greenBord: "#86efac",
    amber: "#b45309",
    amberBg: "#fffbeb",
    amberBord: "#fcd34d",
    gray50: "#f8fafc",
    gray100: "#f1f5f9",
    gray200: "#e2e8f0",
    gray400: "#94a3b8",
    gray600: "#475569",
    gray700: "#334155",
    gray900: "#0f172a",
    white: "#ffffff",
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const cs = StyleSheet.create({

    section: {
        marginBottom: 4,
        border: "1 solid #000000",
        borderRadius: 4,
        overflow: "hidden",
        backgroundColor: C.white,
    },

    // Title bar
    titleBar: {
        backgroundColor: C.navy,
        paddingVertical: 5,
        paddingHorizontal: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    titleText: {
        fontSize: 11,
        fontWeight: "bold",
        color: C.white,
    },
    titleBadge: {
        backgroundColor: C.teal,
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 10,
    },
    titleBadgeText: {
        fontSize: 7,
        color: C.white,
        fontWeight: "bold",
    },

    // Meta strip
    metaStrip: {
        flexDirection: "row",
        flexWrap: "wrap",
        backgroundColor: C.gray50,
        borderBottom: "0.5 solid " + C.gray200,
        paddingVertical: 5,
        paddingHorizontal: 10,
        gap: 8,
    },
    metaChunk: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        borderRight: "0.5 solid " + C.gray200,
        paddingRight: 10,
        marginRight: 10,
        minWidth: "30%",
    },
    metaChunkLast: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        minWidth: "30%",
    },
    metaDot: {
        width: 5,
        height: 5,
        borderRadius: 3,
        backgroundColor: C.teal,
        marginRight: 5,
    },
    metaLabel: {
        fontSize: 10.5,
        fontWeight: "bold",
        color: C.gray600,
        marginRight: 3,
    },
    metaValue: {
        fontSize: 10,
        fontWeight: "bold",
        color: C.gray900,
    },

    // No-Growth banner
    noGrowthWrap: {
        margin: 8,
        borderRadius: 5,
        border: "1 solid " + C.greenBord,
        backgroundColor: C.greenBg,
        overflow: "hidden",
    },
    noGrowthAccent: {
        backgroundColor: C.green,
        width: 5,
        position: "absolute",
        top: 0,
        bottom: 0,
        left: 0,
    },
    noGrowthBody: {
        paddingVertical: 10,
        paddingLeft: 18,
        paddingRight: 12,
    },
    noGrowthIconRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 3,
    },
    noGrowthCheckCircle: {
        width: 14,
        height: 14,
        borderRadius: 7,
        backgroundColor: C.green,
        marginRight: 7,
        alignItems: "center",
        justifyContent: "center",
    },
    noGrowthCheckText: {
        color: C.white,
        fontSize: 9,
        fontWeight: "bold",
    },
    noGrowthTitle: {
        fontSize: 10.5,
        fontWeight: "bold",
        color: C.green,
    },
    noGrowthSub: {
        fontSize: 8.5,
        color: "#166534",
        lineHeight: 1.4,
    },
    noGrowthHint: {
        fontSize: 7.5,
        color: C.gray600,
        marginTop: 5,
        borderTop: "0.5 solid " + C.greenBord,
        paddingTop: 4,
        lineHeight: 1.4,
    },

    // Organism card
    orgCard: {
        marginHorizontal: 8,
        marginTop: 6,
        marginBottom: 2,
        border: "0.75 solid " + C.navyLight,
        borderRadius: 4,
        overflow: "hidden",
    },
    orgHeader: {
        backgroundColor: C.navy,
        paddingVertical: 5,
        paddingHorizontal: 8,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    orgIndexBadge: {
        backgroundColor: C.teal,
        width: 16,
        height: 16,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "center",
        marginRight: 6,
    },
    orgIndexText: {
        fontSize: 7.5,
        fontWeight: "bold",
        color: C.white,
    },
    orgNameRow: {
        flexDirection: "row",
        alignItems: "center",
        flex: 1,
    },
    orgName: {
        fontSize: 10,
        fontWeight: "bold",
        color: C.white,
        fontStyle: "italic",
    },
    sirSummaryRow: {
        flexDirection: "row",
        gap: 4,
    },
    sirBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 3,
        minWidth: 28,
        alignItems: "center",
    },
    sirBadgeS: { backgroundColor: "#16a34a" },
    sirBadgeI: { backgroundColor: "#d97706" },
    sirBadgeR: { backgroundColor: "#dc2626" },
    sirBadgeText: {
        fontSize: 7,
        fontWeight: "bold",
        color: C.white,
    },

    orgMeta: {
        flexDirection: "row",
        backgroundColor: "#eff6ff",
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderBottom: "0.5 solid #bfdbfe",
        gap: 16,
    },
    orgMetaItem: {
        flexDirection: "row",
        alignItems: "center",
    },
    orgMetaLabel: {
        fontSize: 9.5,
        fontWeight: "bold",
        color: "#1d4ed8",
        marginRight: 3,
    },
    orgMetaValue: {
        fontSize: 9.5,
        color: "#1e3a8a",
    },

    // Antibiogram table
    abTable: { width: "100%" },
    abHeaderRow: {
        flexDirection: "row",
        backgroundColor: C.gray700,
        minHeight: 20,
    },
    abHeaderCell: {
        fontSize: 9.5,
        fontWeight: "bold",
        color: C.white,
        paddingVertical: 4,
        paddingHorizontal: 5,
        textAlign: "center",
        justifyContent: "center",
        alignItems: "center",
    },
    abDataRow: {
        flexDirection: "row",
        borderBottom: "0.25 solid " + C.gray200,
        minHeight: 16,
        alignItems: "stretch",
    },
    abDataRowAlt: { backgroundColor: C.gray50 },
    abDataRowLast: { borderBottom: "none" },
    abDataCell: {
        paddingVertical: 3,
        paddingHorizontal: 5,
        justifyContent: "center",
    },

    colAntibiotic: { width: "26%", borderRight: "0.25 solid " + C.gray200 },
    colBrand: { width: "22%", borderRight: "0.25 solid " + C.gray200 },
    colClass: { width: "18%", borderRight: "0.25 solid " + C.gray200 },
    colSIR: { width: "22%", borderRight: "0.25 solid " + C.gray200 },
    colZone: { width: "12%" },

    abAntibioticText: { fontSize: 9.5, fontWeight: "bold", color: C.gray900 },
    abClassText: { fontSize: 9.5, color: C.gray600, textAlign: "center" },
    abZoneText: { fontSize: 8, color: C.gray700, textAlign: "center" },

    sirPillWrap: { alignItems: "center", justifyContent: "center" },
    sirPill: {
        paddingHorizontal: 8,
        paddingVertical: 2.5,
        borderRadius: 3,
        alignSelf: "center",
    },
    sirPillS: { backgroundColor: "#dcfce7", border: "0.75 solid #16a34a" },
    sirPillI: { backgroundColor: "#fef9c3", border: "0.75 solid #ca8a04" },
    sirPillR: { backgroundColor: "#fee2e2", border: "0.75 solid #dc2626" },
    sirTextS: { fontSize: 8.5, fontWeight: "bold", color: "#15803d", textAlign: "center" },
    sirTextI: { fontSize: 8.5, fontWeight: "bold", color: "#92400e", textAlign: "center" },
    sirTextR: { fontSize: 8.5, fontWeight: "bold", color: "#991b1b", textAlign: "center" },

    // Legend
    legendRow: {
        flexDirection: "row",
        paddingVertical: 4,
        paddingHorizontal: 8,
        backgroundColor: C.gray100,
        borderTop: "0.5 solid " + C.gray200,
        gap: 10,
        alignItems: "center",
    },
    legendLabel: {
        fontSize: 7,
        fontWeight: "bold",
        color: C.gray600,
        marginRight: 4,
    },
    legendItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
    },
    legendDot: { width: 8, height: 8, borderRadius: 2 },
    legendDotS: { backgroundColor: "#dcfce7", border: "0.5 solid #16a34a" },
    legendDotI: { backgroundColor: "#fef9c3", border: "0.5 solid #ca8a04" },
    legendDotR: { backgroundColor: "#fee2e2", border: "0.5 solid #dc2626" },
    legendText: { fontSize: 7, color: C.gray600 },

    // Remarks
    remarksBox: {
        margin: 8,
        marginTop: 4,
        padding: 7,
        backgroundColor: C.amberBg,
        border: "0.75 solid " + C.amberBord,
        borderRadius: 4,
        borderLeft: "3 solid " + C.amber,
    },
    remarksLabel: {
        fontSize: 7.5,
        fontWeight: "bold",
        color: C.amber,
        marginBottom: 2,
    },
    remarksText: {
        fontSize: 8.5,
        color: C.gray700,
        lineHeight: 1.5,
    },

    padBottom: { height: 6 },
});

// ─── SIR config ───────────────────────────────────────────────────────────────

const SIR_CFG: Record<SIR, {
    pill: object; text: object; badge: object; label: string;
}> = {
    S: { pill: cs.sirPillS, text: cs.sirTextS, badge: cs.sirBadgeS, label: "Sensitive" },
    I: { pill: cs.sirPillI, text: cs.sirTextI, badge: cs.sirBadgeI, label: "Intermediate" },
    R: { pill: cs.sirPillR, text: cs.sirTextR, badge: cs.sirBadgeR, label: "Resistant" },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const MetaChunk = ({ label, value, isLast = false }: {
    label: string; value: string; isLast?: boolean;
}) => (
    <View style={isLast ? cs.metaChunkLast : cs.metaChunk}>
        <View style={cs.metaDot} />
        <Text style={cs.metaLabel}>{label}</Text>
        <Text style={cs.metaValue}>{value}</Text>
    </View>
);

// ✅ Helper function for condition text
const getConditionText = (condition?: string) => {
    switch (condition) {
        case 'aerobic': return 'Aerobic';
        case 'anaerobic': return 'Anaerobic';
        case 'both': return 'Aerobic + Anaerobic';
        default: return '';
    }
};

const SIRSummary = ({ antibiotics }: { antibiotics: AntibioticResult[] }) => (
    <View style={cs.sirSummaryRow}>
        {(["S", "I", "R"] as SIR[]).map(v => (
            <View key={v} style={[cs.sirBadge, SIR_CFG[v].badge]}>
                <Text style={cs.sirBadgeText}>
                    {v}: {antibiotics.filter(a => a.result === v).length}
                </Text>
            </View>
        ))}
    </View>
);

// ✅ Shared helper for incubation
const formatIncubation = (hours?: number) => {
    if (!hours) return "";
    if (hours >= 24 && hours % 24 === 0) return `${hours / 24} days`;
    return `${hours} hours`;
}

const NoGrowthBanner = ({ hours, condition, temperature }: { hours: number; condition?: string; temperature?: number }) => (
    <View style={cs.noGrowthWrap}>
        <View style={cs.noGrowthAccent} />
        <View style={cs.noGrowthBody}>
            <View style={cs.noGrowthIconRow}>
                <View style={cs.noGrowthCheckCircle}>
                    <Text style={cs.noGrowthCheckText}>✓</Text>
                </View>
                <Text style={cs.noGrowthTitle}>No Growth After {formatIncubation(hours)}</Text>
            </View>
            <Text style={cs.noGrowthSub}>
                Culture sterile — No organisms isolated. No antibiogram required.
            </Text>
            {/* ✅ Show incubation details if available */}
            {(condition || temperature) && (
                <Text style={[cs.noGrowthSub, { marginTop: 4 }]}>
                    {condition && `Condition: ${getConditionText(condition)}`}
                    {condition && temperature && " • "}
                    {temperature && `Temp: ${temperature}°C`}
                </Text>
            )}
            <Text style={cs.noGrowthHint}>
                Interpretation: No bacterial or fungal growth detected after {hours && ` • Incubation: ${formatIncubation(hours)}`} of incubation
                {condition ? ` under ${getConditionText(condition).toLowerCase()}` : ''} conditions.
            </Text>
        </View>
    </View>
);

const AntibiogramLegend = () => (
    <View style={cs.legendRow}>
        <Text style={cs.legendLabel}>KEY:</Text>
        {([
            { v: "S" as SIR, dot: cs.legendDotS, text: "S = Sensitive" },
            { v: "I" as SIR, dot: cs.legendDotI, text: "I = Intermediate" },
            { v: "R" as SIR, dot: cs.legendDotR, text: "R = Resistant" },
        ]).map(({ v, dot, text }) => (
            <View key={v} style={cs.legendItem}>
                <View style={[cs.legendDot, dot]} />
                <Text style={cs.legendText}>{text}</Text>
            </View>
        ))}
    </View>
);

const AntibiogramTable = ({ antibiotics }: { antibiotics: AntibioticResult[] }) => {

    const hasZoneOrMic = antibiotics.some(a => a.zone || a.mic)
    const rows = pairAntibiotics(antibiotics)

    return (
        <View>
            <View
                style={{
                    flexDirection: "row",
                    borderBottom: "1 solid #9ca3af",
                    paddingVertical: 3,
                }}
            >
                {/* Left column */}
                <View style={{ width: "50%", flexDirection: "row", paddingHorizontal: 6 }}>
                    <Text style={{ width: "65%", fontSize: 10, fontWeight: "bold" }}>
                        Antibiotic
                    </Text>

                    <Text style={{ width: "15%", fontSize: 10, fontWeight: "bold", textAlign: "center" }}>
                        Result
                    </Text>

                    {hasZoneOrMic && (
                        <Text style={{ width: "20%", fontSize: 10, fontWeight: "bold", textAlign: "right" }}>
                            Zone/MIC
                        </Text>
                    )}
                </View>

                {/* Right column */}
                <View style={{ width: "50%", flexDirection: "row", paddingHorizontal: 6 }}>
                    <Text style={{ width: "65%", fontSize: 10, fontWeight: "bold" }}>
                        Antibiotic
                    </Text>

                    <Text style={{ width: "15%", fontSize: 10, fontWeight: "bold", textAlign: "center" }}>
                        Result
                    </Text>

                    {hasZoneOrMic && (
                        <Text style={{ width: "20%", fontSize: 10, fontWeight: "bold", textAlign: "right" }}>
                            Zone/MIC
                        </Text>
                    )}
                </View>
            </View>

            {rows.map((pair, i) => (
                <View key={i} style={{
                    flexDirection: "row",
                    borderBottom: "0.5 solid #d1d5db",
                    minHeight: 18
                }}>

                    {pair.map((ab, j) => (

                        <View key={j} style={{
                            width: "50%",
                            flexDirection: "row",
                            paddingVertical: 3,
                            paddingHorizontal: 6,
                            borderRight: j === 0 ? "0.5 solid #e5e7eb" : undefined
                        }}>

                            <Text style={{ width: "65%", fontSize: 9.5, fontWeight: "bold" }}>
                                {ab.name}
                            </Text>

                            <Text style={{ width: "15%", fontSize: 9.5, textAlign: "center" }}>
                                {ab.result}
                            </Text>

                            <Text style={{ width: "20%", fontSize: 9.5, textAlign: "right" }}>
                                {ab.zone ? `${ab.zone} mm` : ""}
                            </Text>
                        </View>

                    ))}

                </View>

            ))}
            <View style={{ marginTop: 6, flexDirection: "row" }}>
                <Text style={{ fontSize: 9, color: "#15803d", marginRight: 10 }}>
                    S = Sensitive
                </Text>
                <Text style={{ fontSize: 9, color: "#ca8a04", marginRight: 10 }}>
                    I = Intermediate
                </Text>
                <Text style={{ fontSize: 9, color: "#b91c1c" }}>
                    R = Resistant
                </Text>
            </View>
        </View>
    )
}

const OrganismCard = ({ org, index }: { org: CultureOrganism; index: number }) => (
    <View style={cs.orgCard} wrap={false}>
        <View style={cs.orgHeader}>
            <View style={cs.orgNameRow}>
                <View style={cs.orgIndexBadge}>
                    <Text style={cs.orgIndexText}>{index + 1}</Text>
                </View>
                <Text style={cs.orgName}>{org.name || "Unknown Organism"}</Text>
            </View>
            {(org.antibiotics?.length ?? 0) > 0 && (
                <SIRSummary antibiotics={org.antibiotics} />
            )}
        </View>

        {(org.colonyCount || org.gramStain) && (
            <View style={cs.orgMeta}>
                {org.colonyCount && (
                    <View style={cs.orgMetaItem}>
                        <Text style={cs.orgMetaLabel}>Colony Count:</Text>
                        <Text style={cs.orgMetaValue}>{org.colonyCount}</Text>
                    </View>
                )}
                {org.gramStain && (
                    <View style={cs.orgMetaItem}>
                        <Text style={cs.orgMetaLabel}>Gram Stain:</Text>
                        <Text style={cs.orgMetaValue}>{org.gramStain}</Text>
                    </View>
                )}
            </View>
        )}

        {(org.antibiotics?.length ?? 0) > 0 && (
            <AntibiogramTable antibiotics={org.antibiotics} />
        )}
    </View>
);

// ─── Main Export ──────────────────────────────────────────────────────────────

export const CultureReportSection = ({ cultureData }: { cultureData: CultureData }) => {
    if (!cultureData) return null;

    const hasGramStain =
        cultureData.gramStainPreliminary &&
        cultureData.gramStainPreliminary !== "Not Done";

    // ✅ Build meta strip items including new fields
    const metaItems = [
        { label: "Specimen:", value: cultureData.specimenType || "—" },
       { label: "Incubation:", value: formatIncubation(cultureData.incubationHours) },
    ];

    // ✅ Add condition if available
    if (cultureData.incubationCondition) {
        metaItems.push({
            label: "Condition:",
            value: getConditionText(cultureData.incubationCondition)
        });
    }

    // ✅ Add temperature if available
    if (cultureData.temperature) {
        metaItems.push({
            label: "Temp:",
            value: `${cultureData.temperature}°C`
        });
    }

    // ✅ Add gram stain or result summary
    metaItems.push({
        label: hasGramStain ? "Gram Stain:" : "Result:",
        value: hasGramStain
            ? cultureData.gramStainPreliminary!
            : cultureData.noGrowth
                ? "No Growth"
                : `${cultureData.organisms?.length ?? 0} organism(s) isolated`,
    });

    return (
        <View style={cs.section}>
            {/* ── Title bar ── */}
            <View style={cs.titleBar}>
                <Text style={cs.titleText}>Culture & Sensitivity Report</Text>
                <View style={cs.titleBadge}>
                    <Text style={cs.titleBadgeText}>MICROBIOLOGY</Text>
                </View>
            </View>

            {/* ── Dynamic Meta strip ── */}
            <View style={cs.metaStrip}>
                {metaItems.map((item, idx) => (
                    <MetaChunk
                        key={idx}
                        label={item.label}
                        value={item.value}
                        isLast={idx === metaItems.length - 1}
                    />
                ))}
            </View>

            {/* ── Body ── */}
            {cultureData.noGrowth ? (
                <NoGrowthBanner
                    hours={cultureData.incubationHours ?? 48}
                    condition={cultureData.incubationCondition}
                    temperature={cultureData.temperature}
                />
            ) : (
                <View>
                    {(cultureData.organisms || []).length > 0
                        ? (cultureData.organisms).map((org, idx) => (
                            <OrganismCard key={idx} org={org} index={idx} />
                        ))
                        : <NoGrowthBanner
                            hours={cultureData.incubationHours ?? 48}
                            condition={cultureData.incubationCondition}
                            temperature={cultureData.temperature}
                        />
                    }
                </View>
            )}

            {/* ── Remarks ── */}
            {cultureData.remarks?.trim() && (
                <View style={cs.remarksBox}>
                    <Text style={cs.remarksLabel}>REMARKS</Text>
                    <Text style={cs.remarksText}>{cultureData.remarks}</Text>
                </View>
            )}

            <View style={cs.padBottom} />
        </View>
    );
};

export default CultureReportSection;