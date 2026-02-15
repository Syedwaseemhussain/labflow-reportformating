// result-utils.ts

export interface ResultIndicator {
  direction: "up" | "down" | "normal";
  showArrow: boolean;
  arrow: string;
  isOutOfRange: boolean;
  severity: "normal" | "borderline" | "abnormal" | "critical";
  label?: string;
  arrowStyle?: any;
  valueStyle?: any;
}

export function getResultIndicator(
  value: string,
  normalRange: string,
  parameterName?: string,
  patientContext?: { gender?: "male" | "female"; age?: number }
): ResultIndicator {
  if (!value?.trim() || !normalRange?.trim()) {
    return makeResult("normal", false, "Normal", "normal");
  }
  const cleanedValue = value.replace(/[↑↓]\s*/g, "").trim();
  const num = parseFloat(cleanedValue.replace(/[<>=]/g, "").trim());
  if (isNaN(num)) return evaluateQualitative(cleanedValue, normalRange);
  const range = normalizeRange(normalRange);
  return evaluateNumeric(num, range, parameterName, patientContext);
}

function evaluateQualitative(value: string, normalRange: string): ResultIndicator {
  const v = value.toLowerCase();
  const r = normalRange.toLowerCase();
  const isNormal = v.includes("negative") || v.includes("absent") || v.includes("normal") || r.includes(v);
  const isAbnormal = v.includes("positive") || v.includes("present") || v.includes("abnormal");
  if (isNormal) return makeResult("normal", false, "Normal", "normal");
  if (isAbnormal) return makeResult("up", true, "Abnormal", "abnormal");
  return makeResult("normal", false, "Normal", "normal");
}

function evaluateNumeric(
  num: number,
  range: string,
  paramName?: string,
  context?: { gender?: "male" | "female"; age?: number }
): ResultIndicator {
  const name = paramName?.toLowerCase() || "";

  // FIX #3: WHO fixed thresholds — comment preserved so future devs don't remove
  if (name.includes("hba1c")) {
    if (num < 5.7) return makeResult("normal", false, "Normal", "normal");
    if (num <= 6.4) return makeResult("normal", false, "Prediabetes", "borderline");
    return makeResult("up", true, "Diabetes", "critical");
  }

  // Labeled ranges — handles compound AND single-part
  // e.g. "<100 (Normal) 100-125 (Impaired), >=126 (Diabetes)"  or  "<5 (Acceptable)"
  if (range.includes("(")) {
    const result = matchLabeledParts(num, splitIntoParts(range));
    if (result) return result;
    // null means value is outside all defined labeled segments
    // fall through to comparative fallback below
  }

  // Gender-specific  e.g. "Male: 13.5-17.5, Female: 12-16"
  if (context?.gender) {
    const result = matchGenderRange(num, range, context.gender);
    if (result) return result;
  }

  // Plain X-Y
  const simple = range.match(/([\d.]+)\s*-\s*([\d.]+)/);
  if (simple) {
    const lo = parseFloat(simple[1]);
    const hi = parseFloat(simple[2]);
    if (num < lo) return makeResult("down", true, "Low", "abnormal");
    if (num > hi) return makeResult("up", true, "High", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  // Single comparative  <X  <=X  >X  >=X
  // Safe: if labeled range matched above we already returned.
  // This only fires when value is outside all labeled segments (e.g. "8" with "<5 (Acceptable)").
  const lt = range.match(/<=?\s*([\d.]+)/);
  if (lt) {
    const t = parseFloat(lt[1]);
    if (num > t) return makeResult("up", true, "High", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }
  const gt = range.match(/>=?\s*([\d.]+)/);
  if (gt) {
    const t = parseFloat(gt[1]);
    if (num < t) return makeResult("down", true, "Low", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  return makeResult("normal", false, "Normal", "normal");
}

// Splits "<100 (Normal) 100-125 (Impaired), >=126 (Diabetes)"
// into ["<100 (Normal)", "100-125 (Impaired)", ">=126 (Diabetes)"]
function splitIntoParts(range: string): string[] {
  const byComma = range.split(/[,;]/).map(s => s.trim()).filter(Boolean);
  const result: string[] = [];
  for (const chunk of byComma) {
    const sub = chunk.split(/(?<=\))\s+(?=[<>]|\d)/).map(s => s.trim()).filter(Boolean);
    result.push(...sub);
  }
  return result;
}

function matchLabeledParts(num: number, parts: string[]): ResultIndicator | null {
  for (const part of parts) {
    const labelMatch = part.match(/\(([^)]+)\)/);
    const label = labelMatch?.[1]?.trim() || "";
    const numeric = part.replace(/\([^)]*\)/g, "").trim();

    // X - Y
    const rangeMatch = numeric.match(/([\d.]+)\s*-\s*([\d.]+)/);
    if (rangeMatch) {
      const lo = parseFloat(rangeMatch[1]);
      const hi = parseFloat(rangeMatch[2]);
      if (num >= lo && num <= hi) {
        const sev = labelToSeverity(label);
        // FIX #1: direction from label, not severity
        const dir = sev === "normal" ? "normal" : labelToDirection(label);
        return makeResult(dir, dir !== "normal", label || "In Range", sev);
      }
      continue;
    }

    // < X or <= X
    const ltMatch = numeric.match(/^<=?\s*([\d.]+)/);
    if (ltMatch) {
      const threshold = parseFloat(ltMatch[1]);
      const inRange = numeric.startsWith("<=") ? num <= threshold : num < threshold;
      if (inRange) {
        const sev = labelToSeverity(label);
        const dir = sev === "normal" ? "normal" : labelToDirection(label, "down");
        return makeResult(dir, dir !== "normal", label || "Normal", sev);
      }
      continue;
    }

    // > X or >= X
    const gtMatch = numeric.match(/^>=?\s*([\d.]+)/);
    if (gtMatch) {
      const threshold = parseFloat(gtMatch[1]);
      const inRange = numeric.startsWith(">=") ? num >= threshold : num > threshold;
      if (inRange) {
        const sev = labelToSeverity(label);
        // FIX #1: >=126 (Diabetes) → always UP
        const dir = sev === "normal" ? "normal" : labelToDirection(label, "up");
        return makeResult(dir, dir !== "normal", label || "High", sev);
      }
      continue;
    }
  }
  return null;
}

function matchGenderRange(num: number, range: string, gender: "male" | "female"): ResultIndicator | null {
  const regex = new RegExp(`${gender}[:\\s]+([\\d.]+)\\s*-\\s*([\\d.]+)`, "i");
  const match = range.match(regex);
  if (!match) return null;
  const lo = parseFloat(match[1]);
  const hi = parseFloat(match[2]);
  if (num < lo) return makeResult("down", true, "Low", "abnormal");
  if (num > hi) return makeResult("up", true, "High", "abnormal");
  return makeResult("normal", false, "Normal", "normal");
}

// FIX #2: Unknown label → "normal" (not "abnormal")
// Rationale: false red flags ("Acceptable" flagged as abnormal) are worse than silent unknowns.
function labelToSeverity(label: string): "normal" | "borderline" | "abnormal" | "critical" {
  const l = label.toLowerCase();
  if (l.includes("diabetes") || l.includes("critical") || l.includes("toxic") || l.includes("severe")) return "critical";
  if (l.includes("impaired") || l.includes("borderline") || l.includes("prediabetes") || l.includes("equivocal")) return "borderline";
  if (l.includes("normal") || l.includes("negative") || l.includes("adequate") || l.includes("sufficient") ||
    l.includes("acceptable") || l.includes("optimal") || l.includes("reference")) return "normal";
  if (l.includes("high") || l.includes("low") || l.includes("abnormal") || l.includes("positive") ||
    l.includes("deficient") || l.includes("elevated")) return "abnormal";
  return "normal"; // FIX #2: unknown → normal
}

// FIX #1: Direction from label semantics
// fallback: "up" for >X patterns, "down" for <X patterns (passed by caller)
// Neutral labels (Impaired, Borderline) use the fallback
function labelToDirection(label: string, fallback: "up" | "down" = "up"): "up" | "down" | "normal" {
  const l = label.toLowerCase();
  if (l.includes("low") || l.includes("deficient") || l.includes("insufficient") || l.includes("hypoglycemia")) return "down";
  if (l.includes("high") || l.includes("elevated") || l.includes("diabetes") || l.includes("positive") ||
    l.includes("abnormal") || l.includes("critical") || l.includes("toxic")) return "up";
  return fallback;
}

function normalizeRange(range: string): string {
  return range
    .replace(/≥/g, ">=").replace(/≤/g, "<=")
    .replace(/[–—]/g, "-")
    .replace(/\s*to\s*/gi, " - ")
    .replace(/\s+/g, " ")
    .trim();
}

function makeResult(
  direction: "up" | "down" | "normal",
  showArrow: boolean,
  label: string,
  severity: "normal" | "borderline" | "abnormal" | "critical"
): ResultIndicator {
  const arrow = direction === "up" ? "↑" : direction === "down" ? "↓" : "";
  return {
    direction, showArrow, arrow,
    isOutOfRange: severity === "abnormal" || severity === "critical",
    severity, label,
    arrowStyle: showArrow ? { fontSize: 5, color: "#000000" } : undefined,
    valueStyle: { color: "#000000" },
  };
}