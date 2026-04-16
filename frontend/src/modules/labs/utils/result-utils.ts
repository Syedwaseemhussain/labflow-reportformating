/**
 * result-utils.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * SaaS LIMS — Pure Range Evaluator
 *
 * RESPONSIBILITY:
 *   Given a raw result value and a normal-range string (sourced from DB),
 *   return a structured ResultIndicator.
 *
 * EXPLICITLY NOT RESPONSIBLE FOR:
 *   - Any test-specific clinical knowledge (HbA1c, eGFR, etc.)
 *   - WHO / ADA / IFCC guidelines
 *   - Lab-specific business rules
 *   - Unit conversion
 *
 * All domain knowledge lives in the DB (test_parameters.normal_range).
 * This module is a dumb-but-robust evaluator of whatever range string arrives.
 *
 * SUPPORTED RANGE STRING FORMATS (configured per-lab in DB):
 *   Plain numeric       "0.2 - 1.0"
 *   Comparative         "< 45"  ">= 10"  "Upto 306"
 *   Gender-segmented    "Male: 13.5 - 17.5\nFemale: 12 - 16"
 *   Age-segmented       "1 - 30 days: < 25\n2 - 12 months: < 35"
 *   Others fallback     "Male: < 45\nFemale: < 34\nOthers: < 40"
 *   Labeled multi-seg   "< 100 (Normal), 100 - 125 (Impaired), >= 126 (Diabetes)"
 *   Qualitative         "Negative"  "Absent"
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ─────────────────────────────────────────────
// PUBLIC TYPES
// ─────────────────────────────────────────────

/**
 * Patient context passed in from the calling service.
 * Age MUST be in days — single unit eliminates the "25 years vs 25 days" bug.
 * Use buildPatientContext() helper to convert years/months/days safely.
 */
export interface PatientContext {
  gender?: "male" | "female";
  ageInDays?: number;
}

export interface ResultIndicator {
  direction: "up" | "down" | "normal";
  showArrow: boolean;
  arrow: "↑" | "↓" | "";
  isOutOfRange: boolean;
  severity: "normal" | "borderline" | "abnormal" | "critical";
  label: string;
  arrowStyle?: { fontSize: number; color: string };
  valueStyle: { color: string };
}

// ─────────────────────────────────────────────
// INTERNAL TYPES
// ─────────────────────────────────────────────

type Severity = ResultIndicator["severity"];
type Direction = ResultIndicator["direction"];
type ConditionType = "gender" | "age" | "others" | "universal";

interface RangeSegment {
  conditionType: ConditionType;
  gender?: "male" | "female";
  ageMinDays?: number; // inclusive
  ageMaxDays?: number; // inclusive
  expression: string; // cleaned numeric expression: "< 45", "0.2 - 1.0"
}

// ─────────────────────────────────────────────
// ENTRY POINT
// ─────────────────────────────────────────────

export function getResultIndicator(
  value: string,
  normalRange: string,
  ctx?: PatientContext
): ResultIndicator {
  // Guard — empty inputs → neutral
  if (!value?.trim() || !normalRange?.trim()) {
    return makeResult("normal", false, "Normal", "normal");
  }

  // Strip any stale arrow artefacts from previously stored values (↑ ↓ etc.)
  const cleanedValue = value.replace(/[↑↓→←▲▼]/g, "").trim();

  // FIX: agar value mein alphabets hain → qualitative (1+ Positive, 2+ Reactive etc.)
  // if (/[a-zA-Z]/.test(cleanedValue)) {
  //   return evaluateQualitative(cleanedValue, normalRange);
  // }

  // Qualitative path (non-numeric result)
  const numericValue = cleanedValue
    .replace(/^[<>=]+/, "")
     .replace(/[^\d.,+-]+$/g, "")
    .trim();
  const num = parseNumericToken(numericValue);
  if (isNaN(num)) {
    return evaluateQualitative(cleanedValue, normalRange);
  }

  const normalizedRange = normalizeRange(normalRange);

  // ── Path 1: Labeled multi-segment ─────────────────────────────────────────
  // e.g. "< 100 (Normal), 100-125 (Impaired), >= 126 (Diabetes)"
  // DB stores the label → this module reads it, no hardcoding needed.
  if (normalizedRange.includes("(")) {
    const labeled = evaluateLabeled(num, normalizedRange);
    if (labeled) return labeled;
    // null → value outside all defined labeled segments → fall through
  }

  // Named labeled syntax e.g. "Normal: >60"
  const namedLabeled = evaluateNamedLabeled(num, normalizedRange);
  if (namedLabeled) return namedLabeled;

  // ── Path 2: Context-segmented range ───────────────────────────────────────
  // e.g. gender-specific, age-specific, Others fallback
  const segments = parseSegments(normalizedRange);
  const matched = findSegment(segments, ctx);

  if (matched) {
    return evaluateExpression(num, matched.expression);
  }

  return makeResult("normal", false, "Normal", "normal");
}

// ─────────────────────────────────────────────
// QUALITATIVE EVALUATION
// ─────────────────────────────────────────────

const NORMAL_TOKENS = ["negative", "absent", "normal", "not detected", "no growth", "non-reactive", "none seen"];
const ABNORMAL_TOKENS = ["positive", "present", "detected", "reactive", "growth"];
const BORDERLINE_TOKENS = ["trace", "equivocal"];

function evaluateQualitative(value: string, normalRange: string): ResultIndicator {
  const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
  const v = norm(value);
  const r = norm(normalRange);

  const rangeTokens = r
    .split(/[,;\n\/]+/)
    .map(norm)
    .filter(Boolean);

  // Exact match for normal tokens
  if (NORMAL_TOKENS.includes(v) || rangeTokens.includes(v)) {
    return makeResult("normal", false, "Normal", "normal");
  }

  // Substring detection for abnormal/borderline
  if (ABNORMAL_TOKENS.some(t => v.includes(t))) {
    return makeResult("up", true, "Abnormal", "abnormal");
  }

  if (BORDERLINE_TOKENS.some(t => v.includes(t))) {
    return makeResult("normal", false, "Borderline", "borderline");
  }

  return makeResult("normal", false, "Normal", "normal");
}

// ─────────────────────────────────────────────
// LABELED MULTI-SEGMENT
// "< 100 (Normal), 100 - 125 (Impaired), >= 126 (Diabetes)"
// Label text comes from DB — not hardcoded here.
// ─────────────────────────────────────────────

function evaluateLabeled(num: number, range: string): ResultIndicator | null {
  const parts = splitLabeledParts(range);

  for (const part of parts) {
    const labelMatch = part.match(/\(([^)]+)\)/);
    const label = labelMatch?.[1]?.trim() ?? "";
    const expr = part.replace(/\([^)]*\)/g, "").trim();

    // X - Y
    const rangeMatch = expr.match(/(-?[\d,.]+)\s*-\s*\+?(-?[\d,.]+)/);
    if (rangeMatch) {
      const lo = parseNumericToken(rangeMatch[1]);
      const hi = parseNumericToken(rangeMatch[2]);
      if (num >= lo && num <= hi) {
        return resultFromLabel(label, labelToDirection(label));
      }
      continue;
    }

    // <= X  or  < X
    const ltMatch = expr.match(/^(<=?)\s*([\d,.]+)/);
    if (ltMatch) {
      const t = parseNumericToken(ltMatch[2]);
      const inRange = ltMatch[1] === "<=" ? num <= t : num < t;
      if (inRange) return resultFromLabel(label, labelToDirection(label, "down"));
      continue;
    }

    // >= X  or  > X
    const gtMatch = expr.match(/^(>=?)\s*([\d,.]+)/);
    if (gtMatch) {
      const t = parseNumericToken(gtMatch[2]);
      const inRange = gtMatch[1] === ">=" ? num >= t : num > t;
      if (inRange) return resultFromLabel(label, labelToDirection(label, "up"));
      continue;
    }
  }

  return null; // value outside all segments
}

/** Splits "< 100 (Normal) 100-125 (Impaired), >= 126 (Diabetes)" into 3 parts */
function splitLabeledParts(range: string): string[] {
  const byDelimiter = range.split(/[;]|,(?!\d)/).map(s => s.trim()).filter(Boolean);
  const result: string[] = [];
  for (const chunk of byDelimiter) {
    // Further split on ") <digit" or ") <operator" boundaries within a chunk
    const sub = chunk
      .split(/(?<=\))\s+(?=[<>]|\d)/)
      .map(s => s.trim())
      .filter(Boolean);
    result.push(...sub);
  }
  return result;
}

const NAMED_SKIP_GENDER = /^(?:adult\s+)?(?:male|female)(?:\s+adult)?\s*:/i;
const NAMED_SKIP_OTHERS = /^(?:others?|adults?)\s*:/i;
const NAMED_SKIP_AGE =
  /^(?:\d+\s*(?:days?|months?|years?|yrs?)?\s*(?:-|to)\s*\d+\s*(?:days?|months?|years?|yrs?)|(?:up\s*to|upto)\s*\d+\s*(?:days?|months?|years?|yrs?)|\d+\s*(?:days?|months?|years?|yrs?))\s*:/i
function evaluateNamedLabeled(num: number, range: string): ResultIndicator | null {
  const lines = range
    .split(/\n|;/)
    .flatMap((l) => l.split(/,(?!\s*\d)(?![^(]*\))/))
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (
      NAMED_SKIP_GENDER.test(line) ||
      NAMED_SKIP_OTHERS.test(line) ||
      NAMED_SKIP_AGE.test(line)
    ) continue;

    const match = line.match(/^([^:]+):\s*(.+)$/);
    if (!match) continue;

    const label = match[1].trim();
    const expr = extractExpression(match[2]);
    if (!expr) continue;

    if (matchesExpression(num, expr)) {
      return resultFromLabel(label, labelToDirection(label, expressionDirection(expr)));
    }
  }

  return null;
}

// ─────────────────────────────────────────────
// SEGMENT PARSER
// Converts a raw range string into typed segments.
//
// Supported line patterns:
//   "Male: < 45"
//   "Female: 12 - 16"
//   "Others: 0.2 - 1.0"
//   "1 - 30 days: < 25"
//   "2 - 12 months: < 35"
//   "Upto 15 yrs: < 30"
//   "0.2 - 1.0"  (universal)
// ─────────────────────────────────────────────

function parseSegments(range: string): RangeSegment[] {
  const segments: RangeSegment[] = [];

  // Split on newlines; commas only when NOT inside a plain "X - Y" number pair
  const lines = range
    .split(/\n/)
    .flatMap(l => l.split(/,(?!\s*\d)(?![^(]*\))/)) // comma-split but not inside ()
    .map(l => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    // ── Gender ──────────────────────────────────────────────────────────────
    // "Male: < 45"  "Female Adult: 12 - 16"  "Adult Male: ..."
    const genderMatch = line.match(
      /^(?:adult\s+)?(male|female)(?:\s+adult)?\s*:\s*(.+)/i
    );
    if (genderMatch) {
      const expr = extractExpression(genderMatch[2]);
      if (expr) {
        segments.push({
          conditionType: "gender",
          gender: genderMatch[1].toLowerCase() as "male" | "female",
          expression: expr,
        });
      }
      continue;
    }

    // ── Others / Adults fallback ─────────────────────────────────────────────
    const othersMatch = line.match(/^(?:others?|adults?)\s*:\s*(.+)/i);
    if (othersMatch) {
      const expr = extractExpression(othersMatch[1]);
      if (expr) {
        segments.push({ conditionType: "others", expression: expr });
      }
      continue;
    }

    // ── Age-segmented ────────────────────────────────────────────────────────
    // "1 - 30 days: < 25"  "2 - 12 months: < 35"  "Upto 15 yrs: Upto 645"
    const ageMatch = line.match(/^(.+?)\s*:\s*(.+)$/);
    if (ageMatch) {
      const ageDays = parseAgeLabel(ageMatch[1].trim());
      const expr = extractExpression(ageMatch[2]);
      if (ageDays && expr) {
        segments.push({
          conditionType: "age",
          ageMinDays: ageDays[0],
          ageMaxDays: ageDays[1],
          expression: expr,
        });
        continue;
      }
    }

    // ── Universal ────────────────────────────────────────────────────────────
    const expr = extractExpression(line);
    if (expr) {
      segments.push({ conditionType: "universal", expression: expr });
    }
  }

  // Always guarantee at least one universal fallback
  if (!segments.length) {
    segments.push({ conditionType: "universal", expression: range });
  }

  return segments;
}

// ─────────────────────────────────────────────
// SEGMENT MATCHER — PRIORITY ORDER
//
// 1. Age match    (most specific bucket wins — smallest range)
// 2. Gender match (used when age bucket is absent)
// 3. Others       (explicit lab-defined fallback)
// 4. Universal    (last resort)
// ─────────────────────────────────────────────

function findSegment(
  segments: RangeSegment[],
  ctx?: PatientContext
): RangeSegment | null {

  // 1. Age — pick smallest matching bucket (most specific)
  if (ctx?.ageInDays !== undefined) {
    const age = ctx.ageInDays;
    const ageMatches = segments
      .filter(s => s.conditionType === "age" && ageInRange(age, s))
      .sort((a, b) => {
        const sizeA = (a.ageMaxDays ?? Infinity) - (a.ageMinDays ?? 0);
        const sizeB = (b.ageMaxDays ?? Infinity) - (b.ageMinDays ?? 0);
        return sizeA - sizeB; // ascending → smallest = most specific
      });
    if (ageMatches.length) return ageMatches[0];
  }

  // 2. Gender
  if (ctx?.gender) {
    const g = segments.find(
      s => s.conditionType === "gender" && s.gender === ctx.gender
    );
    if (g) return g;
  }

  // 3. Others
  const others = segments.find(s => s.conditionType === "others");
  if (others) return others;

  // 4. Universal
  return segments.find(s => s.conditionType === "universal") ?? null;
}

function ageInRange(ageInDays: number, seg: RangeSegment): boolean {
  return ageInDays >= (seg.ageMinDays ?? 0)
    && ageInDays <= (seg.ageMaxDays ?? Infinity);
}

// ─────────────────────────────────────────────
// EXPRESSION EVALUATOR
// Evaluates a single cleaned numeric expression.
// ─────────────────────────────────────────────

function evaluateExpression(num: number, expr: string): ResultIndicator {
  const e = normalizeRange(expr);

  // X - Y
  const rangeMatch = e.match(/(-?[\d,.]+)\s*-\s*\+?(-?[\d,.]+)/);
  if (rangeMatch) {
    const lo = parseNumericToken(rangeMatch[1]);
    const hi = parseNumericToken(rangeMatch[2]);
    if (num < lo) return makeResult("down", true, "Low", "abnormal");
    if (num > hi) return makeResult("up", true, "High", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  // Upto / Up to (common in ALP, Bilirubin ranges)
  const uptoMatch = e.match(/up\s*to\s*([\d,.]+)/i);
  if (uptoMatch) {
    const t = parseNumericToken(uptoMatch[1]);
    if (num > t) return makeResult("up", true, "High", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  // <= X  or  < X
  const ltMatch = e.match(/^(<=?)\s*([\d,.]+)/);
  if (ltMatch) {
    const t = parseNumericToken(ltMatch[2]);
    const over = ltMatch[1] === "<=" ? num > t : num >= t;
    if (over) return makeResult("up", true, "High", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  // >= X  or  > X
  const gtMatch = e.match(/^(>=?)\s*([\d,.]+)/);
  if (gtMatch) {
    const t = parseNumericToken(gtMatch[2]);
    const under = gtMatch[1] === ">=" ? num < t : num <= t;
    if (under) return makeResult("down", true, "Low", "abnormal");
    return makeResult("normal", false, "Normal", "normal");
  }

  return makeResult("normal", false, "Normal", "normal");
}

function matchesExpression(num: number, expr: string): boolean {
  const e = normalizeRange(expr);

  const rangeMatch = e.match(/(-?[\d,.]+)\s*-\s*\+?(-?[\d,.]+)/);
  if (rangeMatch) {
    const lo = parseNumericToken(rangeMatch[1]);
    const hi = parseNumericToken(rangeMatch[2]);
    return num >= lo && num <= hi;
  }

  const uptoMatch = e.match(/up\s*to\s*([\d,.]+)/i);
  if (uptoMatch) {
    const t = parseNumericToken(uptoMatch[1]);
    return num <= t;
  }

  const ltMatch = e.match(/^(<=?)\s*([\d,.]+)/);
  if (ltMatch) {
    const t = parseNumericToken(ltMatch[2]);
    return ltMatch[1] === "<=" ? num <= t : num < t;
  }

  const gtMatch = e.match(/^(>=?)\s*([\d,.]+)/);
  if (gtMatch) {
    const t = parseNumericToken(gtMatch[2]);
    return gtMatch[1] === ">=" ? num >= t : num > t;
  }

  return false;
}

function expressionDirection(expr: string): "up" | "down" {
  const e = normalizeRange(expr);

  if (/^up\s*to\s*[\d,.]+/i.test(e)) return "down";
  if (/^(<=?|<)\s*[\d,.]+/.test(e)) return "down";
  if (/^(>=?|>)\s*[\d,.]+/.test(e)) return "up";
  return "up";
}

// ─────────────────────────────────────────────
// LABEL → SEVERITY + DIRECTION
// Generic linguistic mappings — NOT test-specific knowledge.
// Label text is whatever the lab admin stored in DB.
// ─────────────────────────────────────────────

function labelToSeverity(label: string): Severity {
  const l = label.toLowerCase();

  if (["critical", "toxic", "severe", "panic"].some(w => l.includes(w)))
    return "critical";

  if (["borderline", "impaired", "equivocal", "intermediate"].some(w => l.includes(w)))
    return "borderline";

  if (["high", "low", "abnormal", "positive", "deficient",
    "elevated", "excess", "insufficient", "disease",
    "failure", "underweight", "obese", "obesity"
  ].some(w => l.includes(w)))
    return "abnormal";

  if (["normal", "negative", "adequate", "sufficient", "acceptable",
    "optimal", "reference", "in range"].some(w => l.includes(w)))
    return "normal";


  // Unknown label → conservative default (avoid false red flags)
  return "normal";
}

function labelToDirection(label: string, fallback: "up" | "down" = "up"): Direction {
  const l = label.toLowerCase();

  if (["low", "deficient", "insufficient", "below", "failure", "disease"].some(w => l.includes(w)))
    return "down";

  if (["high", "elevated", "excess", "above", "positive",
    "abnormal", "critical", "toxic"].some(w => l.includes(w)))
    return "up";

  const sev = labelToSeverity(label);
  if (sev === "normal") return "normal";

  return fallback; // neutral labels (Impaired, Borderline) → caller's fallback
}

function resultFromLabel(label: string, direction: Direction): ResultIndicator {
  const severity = labelToSeverity(label);
  const dir: Direction =
    severity === "normal" || severity === "borderline"
      ? "normal"
      : direction;
  return makeResult(dir, dir !== "normal", label || "Normal", severity);
}

// ─────────────────────────────────────────────
// AGE LABEL PARSER
// Converts human-readable age strings → [minDays, maxDays]
// Extensible: add patterns as new labs onboard.
// ─────────────────────────────────────────────

function parseAgeLabel(label: string): [number, number] | null {
  const l = label.toLowerCase().trim().replace(/\s+/g, " ");

  // "X - Y days" / "X to Y days"
  const dayRange = l.match(/^(\d+)\s*(?:-|to)\s*(\d+)\s*(?:days?|d)$/);
  if (dayRange) return [+dayRange[1], +dayRange[2]];

  // "X - Y months" / "X to Y months"
  const moRange = l.match(/^(\d+)\s*(?:-|to)\s*(\d+)\s*(?:months?|mos?)$/);
  if (moRange) return [
    Math.round(+moRange[1] * 30.44),
    Math.round(+moRange[2] * 30.44),
  ];

  // "X - Y years / yrs" / "X to Y years"
  const yrRange = l.match(/^(\d+)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)$/);
  if (yrRange) return [
    Math.round(+yrRange[1] * 365.25),
    Math.round(+yrRange[2] * 365.25),
  ];

  // "X months - Y years"
  const moToYr = l.match(/^(\d+)\s*(?:months?|mos?)\s*(?:-|to)\s*(\d+)\s*(?:years?|yrs?)$/);
  if (moToYr) return [
    Math.round(+moToYr[1] * 30.44),
    Math.round(+moToYr[2] * 365.25),
  ];

  // "X years - Y months" (rare, but keep parser tolerant)
  const yrToMo = l.match(/^(\d+)\s*(?:years?|yrs?)\s*(?:-|to)\s*(\d+)\s*(?:months?|mos?)$/);
  if (yrToMo) return [
    Math.round(+yrToMo[2] * 30.44),
    Math.round(+yrToMo[1] * 365.25),
  ];

  // "upto X yrs / years"
  const uptoYr = l.match(/(?:up\s*to|upto)\s*(\d+)\s*(?:years?|yrs?)/);
  if (uptoYr) return [0, Math.round(+uptoYr[1] * 365.25)];

  // "upto X months"
  const uptoMo = l.match(/(?:up\s*to|upto)\s*(\d+)\s*(?:months?|mos?)/);
  if (uptoMo) return [0, Math.round(+uptoMo[1] * 30.44)];

  // "< 1 year" / "less than 1 year"
  const underOneYear = l.match(/^(?:<|less than)\s*1\s*(?:year|yr)$/);
  if (underOneYear) return [0, 364];

  // "< 1 month" / "less than 1 month"
  const underOneMonth = l.match(/^(?:<|less than)\s*1\s*(?:month|mo)$/);
  if (underOneMonth) return [0, 29];

  // "X days" (single e.g. "01 day")
  const singleDay = l.match(/^(\d+)\s*days?$/);
  if (singleDay) return [0, +singleDay[1]];

  // "X months"
  const singleMonth = l.match(/^(\d+)\s*(?:months?|mos?)$/);
  if (singleMonth) return [0, Math.round(+singleMonth[1] * 30.44)];

  // "X years / yrs"
  const singleYear = l.match(/^(\d+)\s*(?:years?|yrs?)$/);
  if (singleYear) return [0, Math.round(+singleYear[1] * 365.25)];

  // Named buckets (extensible)
  if (l.includes("neonat") || l.includes("newborn")) return [0, 28];
  if (l.includes("infant")) return [29, 365];
  if (l.includes("toddler")) return [366, 1095];
  if (l.includes("children") || l.includes("child")) return [0, 6574];
  if (l.includes("adolescen")) return [4745, 6204];
  if (l.includes("adult")) return [6205, 36524];

  return null; // unrecognised → treat line as universal
}

// ─────────────────────────────────────────────
// NUMERIC EXPRESSION EXTRACTOR
// Pulls the numeric part out of a raw range segment string.
// Strips units (mg/dL, U/L, etc.) and trailing noise.
// ─────────────────────────────────────────────

const UNIT_PATTERN =
  /\b(mg\/dl|u\/l|iu\/l|g\/dl|gm\/dl|mmol\/l|umol\/l|ng\/ml|pg\/ml|fl|%|g\/l)\b/gi;

function extractExpression(raw: string): string | null {
  const s = normalizeRange(raw).replace(UNIT_PATTERN, "").trim();

  const rangeMatch = s.match(/^-?[\d,.]+\s*-\s*\+?-?[\d,.]+/);
  if (rangeMatch) return rangeMatch[0];

  const compMatch = s.match(/^(<=?|>=?)\s*[\d,.]+/);
  if (compMatch) return compMatch[0];

  const uptoMatch = s.match(/^up\s*to\s*[\d,.]+/i);
  if (uptoMatch) return uptoMatch[0];

  const uptoShort = s.match(/^upto\s*[\d,.]+/i);
  if (uptoShort) return uptoShort[0];

  return null;
}

// ─────────────────────────────────────────────
// NORMALIZER
// Unicode → ASCII. Does NOT strip descriptors — parser's job.
// ─────────────────────────────────────────────

function normalizeRange(range: string): string {
  return range
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[–—−]/g, "-")
    .replace(/(\d)\s*-\s*(\d)/g, "$1 - $2")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function parseNumericToken(token: string): number {
  const s = token.trim();

  // Decimal comma locale support: "0,7" -> 0.7
  if (s.includes(",") && !s.includes(".")) {
    const commaCount = (s.match(/,/g) || []).length;
    if (commaCount === 1) {
      const [left, right] = s.split(",");
      if (/^\d+$/.test(left) && /^\d{1,2}$/.test(right)) {
        return parseFloat(`${left}.${right}`);
      }
    }
  }

  // Thousand separators: "1,50,000" -> 150000
  return parseFloat(s.replace(/,/g, ""));
}

// ─────────────────────────────────────────────
// RESULT FACTORY
// ─────────────────────────────────────────────

function makeResult(
  direction: Direction,
  showArrow: boolean,
  label: string,
  severity: Severity
): ResultIndicator {
  return {
    direction,
    showArrow,
    arrow: direction === "up" ? "↑" : direction === "down" ? "↓" : "",
    isOutOfRange: severity === "abnormal" || severity === "critical",
    severity,
    label,
    arrowStyle: showArrow ? { fontSize: 5, color: "#000000" } : undefined,
    valueStyle: { color: "#000000" },
  };
}

// ─────────────────────────────────────────────
// PUBLIC HELPER — buildPatientContext()
//
// Callers ALWAYS use this instead of constructing PatientContext manually.
// Single conversion point = no age-unit bugs anywhere in the codebase.
//
// Usage:
//   const ctx = buildPatientContext({ gender: "male", ageYears: 35 });
//   getResultIndicator("44", "Male: < 45\nFemale: < 34", ctx);
//   → { direction: "normal", label: "Normal" }
// ─────────────────────────────────────────────

export function buildPatientContext(opts: {
  gender?: "male" | "female";
  ageYears?: number;
  ageMonths?: number;
  ageDays?: number;
}): PatientContext {
  let ageInDays: number | undefined;

  if (opts.ageDays !== undefined) ageInDays = Math.round(opts.ageDays);
  else if (opts.ageMonths !== undefined) ageInDays = Math.round(opts.ageMonths * 30.44);
  else if (opts.ageYears !== undefined) ageInDays = Math.round(opts.ageYears * 365.25);

  return { gender: opts.gender, ageInDays };
}
