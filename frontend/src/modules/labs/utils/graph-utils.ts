// src/modules/labs/utils/graph-utils.ts

// ===============================
// GRAPH ENGINE (Production Safe)
// ===============================

export type GraphMode = "trend" | "profile";

export interface GraphPoint {
    x: Date | number;  // Can be Date for trend, index for profile
    y: number;
}

export interface GraphData {
    label: string;              // parameter name
    unit?: string;
    points: GraphPoint[];
    normalRange?: string;
    xLabels?: string[];          // For profile mode (Fasting, 1h, etc.)
}

export interface TestParameter {
    name: string;
    value: string;
    unit?: string;
    valueType?: string;
    normalRange?: string;
}

export interface TestResult {
    createdAt: string;
    parameters: TestParameter[];
}

/* -------------------------------------------------------
   HELPER: strict numeric detection
------------------------------------------------------- */
function extractNumeric(value?: string): number | null {
    if (!value) return null;

    // Handle special cases like "<10", ">5", "1:128", "1-2"
    const cleaned = value.replace(/[^\d.-]/g, "");
    const num = parseFloat(cleaned);

    return isNaN(num) ? null : num;
}

function isNumericParam(p: TestParameter): boolean {
    if (p.valueType === "number") return true;
    return extractNumeric(p.value) !== null;
}

/* -------------------------------------------------------
   PROFILE TEST DETECTION
------------------------------------------------------- */
function isProfileTest(testName?: string): boolean {
    if (!testName) return false;

    const profileTests = [
        'glucose tolerance',
        'gtt',
        'ogtt',
        'ogct',
        'growth hormone stimulation',
        'cortisol day curve',
        'insulin tolerance'
    ];

    return profileTests.some(name =>
        testName.toLowerCase().includes(name)
    );
}

/* -------------------------------------------------------
   NORMALIZE PROFILE PARAMETER NAMES
------------------------------------------------------- */
const PROFILE_PATTERNS = [
    // Fasting variations
    { patterns: ['fasting', 'fbs', '0 min', '0min', '0 hour', '0hr', 'baseline'], label: 'Fasting', order: 0 },

    // 30 min variations
    { patterns: ['30 min', '30min', '30 minute', '30minute'], label: '30 min', order: 1 },

    // 1 hour variations
    { patterns: ['1 hour', '1hr', '1 h', '60 min', '60min', '60 minute'], label: '1 Hour', order: 2 },

    // 2 hour variations
    { patterns: ['2 hour', '2hr', '2 h', '120 min', '120min', '120 minute'], label: '2 Hours', order: 3 },

    // 3 hour variations
    { patterns: ['3 hour', '3hr', '3 h', '180 min', '180min', '180 minute'], label: '3 Hours', order: 4 }
];

function normalizeProfileParamName(name: string): { label: string; order: number } | null {
    const lower = name.toLowerCase().trim();

    for (const pattern of PROFILE_PATTERNS) {
        if (pattern.patterns.some(p => lower.includes(p))) {
            return { label: pattern.label, order: pattern.order };
        }
    }

    return null; // Not a profile parameter
}

/* -------------------------------------------------------
   MAIN ENGINE
------------------------------------------------------- */
export function buildGraphData(
    currentResult: TestResult | null,
    previousResults: TestResult[] = [],
    testName?: string
): { mode: GraphMode; graphs: GraphData[] } | null {
    if (!currentResult) return null;

    // ---------------------------------
    // ✅ FIX 1: Only latest 3 results
    // ---------------------------------
    const allResults = [currentResult, ...previousResults]
        .filter(Boolean)
        .sort(
            (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() // Latest first
        )
        .slice(0, 3)  // ✅ Only keep latest 3
        .sort(
            (a, b) =>
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() // Oldest first for chart
        );

    // Get numeric parameters
    const numericParams = currentResult.parameters.filter(isNumericParam);
    if (numericParams.length === 0) return null;

    // =========================================
    // MODE A: PROFILE (same visit multi numeric)
    // =========================================
    if (isProfileTest(testName)) {

        // Filter and normalize profile parameters
        const profileParams = numericParams
            .map(p => ({
                original: p,
                normalized: normalizeProfileParamName(p.name)
            }))
            .filter((item): item is { original: TestParameter; normalized: { label: string; order: number } } =>
                
                item.normalized !== null
            )
            .sort((a, b) => a.normalized.order - b.normalized.order);

        if (profileParams.length >= 2) {
            const profilePoints: GraphPoint[] = [];
            const xLabels: string[] = [];

            profileParams.forEach((item, index) => {
                const num = extractNumeric(item.original.value);
                if (num === null) return;

                // ✅ FIX 2: Use index for x-axis in profile mode
                profilePoints.push({
                    x: index,  // Simple index for proper ordering
                    y: num
                });

                xLabels.push(item.normalized.label);
            });

            if (profilePoints.length >= 2) {
                return {
                    mode: "profile",
                    graphs: [{
                        label: testName || "Profile",
                        unit: profileParams[0]?.original.unit || "",
                        points: profilePoints,
                        xLabels
                    }]
                };
            }
        }
    }

    // =========================================
    // MODE B: TREND (multi visit same param)
    // =========================================
    const graphs: GraphData[] = [];

    numericParams.forEach(param => {

        const trendPoints: GraphPoint[] = allResults
            .map(result => {
                const match = result.parameters.find(
                    p => p.name.trim().toLowerCase() === param.name.trim().toLowerCase()
                );

                if (!match) return null;

                const num = extractNumeric(match.value);
                if (num === null) return null;

                return {
                    x: new Date(result.createdAt),
                    y: num
                };
            })
            .filter((p): p is GraphPoint => p !== null);

        // Need at least 2 points for trend
        if (trendPoints.length >= 2) {
            graphs.push({
                label: param.name,
                unit: param.unit,
                points: trendPoints,
                normalRange: param.normalRange
            });
        }
    });

    if (graphs.length > 0) {
        return {
            mode: "trend",
            graphs
        };
    }

    return null;
}