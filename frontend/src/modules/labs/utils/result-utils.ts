interface ResultIndicator {
  direction: "up" | "down" | "normal";
  showArrow: boolean;
  arrow: string;
  isOutOfRange: boolean;
  arrowStyle?: any;
  valueStyle?: any;
  label?: string;
  severity: "normal" | "borderline" | "abnormal" | "critical";
}

// ==================== TEST CATEGORY CONFIGURATION ====================

const TEST_CATEGORIES = {
  ANTIBODY: {
    patterns: [/Anti.*TG|DGP|EMA|Celiac|Gliadin|Transglutaminase|HBsAg|Anti.*HCV|HIV|Syphilis|Rubella/i],
    rules: { showArrowFor: ["positive"] }
  },
  FLUID: {
    patterns: [/Albumin.*Fluid|Fluid.*Albumin|Pleural|Ascitic|CSF|Synovial/i],
    rules: { customHandler: "fluid" }
  },
  QUALITATIVE: {
    patterns: [/Qualitative|Genotype|Blood Group|Color|Appearance|Culture|Reactive/i],
    rules: { type: "qualitative" }
  },
  TUMOR_MARKERS: {
    patterns: [/AFP|CEA|CA.*125|CA.*19.*9|CA.*15.*3|PSA/i],
    rules: { showArrowFor: ["high"], criticalHigh: true }
  },
  CARDIAC: {
    patterns: [/Troponin|BNP|CK.*MB|Cardiac/i],
    rules: { showArrowFor: ["high"], criticalHigh: true }
  },
  DIABETES: {
    patterns: [/HbA1c|Glucose|Blood Sugar|HOMA.*IR/i],
    rules: { showArrowFor: ["high", "low"] }
  },
  VITAMINS: {
    patterns: [/Vitamin.*D|Vitamin.*B12|Folate/i],
    rules: { showArrowFor: ["low"] }
  },
  DEFAULT: {
    patterns: [/.*/],
    rules: { showArrowFor: ["high", "low"] }
  }
};

// ==================== MAIN PRODUCTION FUNCTION ====================

export function getResultIndicator(
  value: string,
  normalRange: string,
  parameterName?: string,
  patientContext?: { gender?: "male" | "female"; age?: number }
): ResultIndicator {
  // Step 1: Clean and parse input
  const { cleanValue, numValue, isNumeric } = cleanAndParseValue(value);

  if (!isNumeric || !normalRange?.trim()) {
    return handleNonNumericOrInvalid(cleanValue, normalRange, parameterName);
  }

  // Step 2: Get test category and rules
  const category = getTestCategory(parameterName);

  // Step 3: Apply category-specific logic
  return evaluateWithCategoryRules(numValue, normalRange, category, parameterName, patientContext);
}

// ==================== MISSING FUNCTIONS ADDED ====================

function cleanAndParseValue(value: string): { cleanValue: string; numValue: number; isNumeric: boolean } {
  const cleanValue = value
    .replace(/[↑↓]\s*/g, '')
    .replace(/(\d)\s+(\d)/g, '$1$2')
    .replace(/[<>=]/g, '')
    .trim();

  const numValue = parseFloat(cleanValue);
  const isNumeric = !isNaN(numValue) && isFinite(numValue);

  return { cleanValue, numValue, isNumeric };
}

function handleNonNumericOrInvalid(cleanValue: string, normalRange: string, parameterName?: string): ResultIndicator {
  // Handle qualitative results
  if (cleanValue && normalRange) {
    return handleQualitativeTests(cleanValue, normalRange);
  }
  return createResult("normal", false, "", "normal");
}

function handleQualitativeTests(cleanValue: string, normalRange: string): ResultIndicator {
  const cleanValueLower = cleanValue.toLowerCase();
  const normalRangeLower = normalRange.toLowerCase();

  if (normalRangeLower.includes(cleanValueLower) ||
    cleanValueLower.includes('negative') ||
    cleanValueLower.includes('absent') ||
    cleanValueLower.includes('normal')) {
    return createResult("normal", false, cleanValue, "normal");
  } else if (cleanValueLower.includes('positive') ||
    cleanValueLower.includes('present') ||
    cleanValueLower.includes('abnormal')) {
    return createResult("up", true, cleanValue, "abnormal");
  }

  return createResult("normal", false, cleanValue, "normal");
}

function getTestCategory(parameterName?: string): keyof typeof TEST_CATEGORIES {
  if (!parameterName) return "DEFAULT";

  for (const [category, config] of Object.entries(TEST_CATEGORIES)) {
    if (category === "DEFAULT") continue;

    for (const pattern of config.patterns) {
      if (pattern.test(parameterName)) {
        return category as keyof typeof TEST_CATEGORIES;
      }
    }
  }

  return "DEFAULT";
}

function extractNumericRanges(normalRange: string): { low: number; mid: number; high: number } {
  const numbers = normalRange.match(/(\d+(?:\.\d+)?)/g)?.map(Number) || [];
  return {
    low: numbers[0] || 0,
    mid: numbers[1] || numbers[0] || 0,
    high: numbers[2] || numbers[1] || numbers[0] || 0
  };
}

// ==================== CATEGORY-SPECIFIC HANDLERS ====================

function evaluateWithCategoryRules(
  numValue: number,
  normalRange: string,
  category: keyof typeof TEST_CATEGORIES,
  parameterName?: string,
  patientContext?: { gender?: "male" | "female"; age?: number }
): ResultIndicator {
  const rules = TEST_CATEGORIES[category].rules;

  switch (category) {
    case "ANTIBODY":
      return handleAntibodyTests(numValue, normalRange, parameterName);
    case "FLUID":
      return handleFluidTests(numValue, normalRange, parameterName);
    case "QUALITATIVE":
      return handleQualitativeTests(numValue.toString(), normalRange);
    case "TUMOR_MARKERS":
    case "CARDIAC":
      return handleCriticalHighTests(numValue, normalRange, rules.criticalHigh);
    case "VITAMINS":
      return handleVitaminTests(numValue, normalRange);
    case "DIABETES":
      return handleDiabetesTests(numValue, normalRange, parameterName);
    default:
      return handleDefaultTests(numValue, normalRange, patientContext);
  }
}

function handleAntibodyTests(numValue: number, normalRange: string, parameterName?: string): ResultIndicator {
  const ranges = extractNumericRanges(normalRange);

  if (numValue < ranges.low) {
    return createResult("normal", false, "Negative", "normal");
  } else if (numValue >= ranges.low && numValue <= ranges.mid) {
    return createResult("normal", false, "Borderline", "borderline");
  } else {
    return createResult("up", true, "Positive", "abnormal");
  }
}

function handleFluidTests(numValue: number, normalRange: string, parameterName?: string): ResultIndicator {
  if (parameterName?.includes("Albumin")) {
    if (numValue < 1.2) {
      return createResult("down", true, "Transudate", "normal");
    } else {
      return createResult("up", true, "Exudate", "abnormal");
    }
  }
  return handleDefaultTests(numValue, normalRange);
}

function handleCriticalHighTests(numValue: number, normalRange: string, isCritical: boolean = true): ResultIndicator {
  const result = handleDefaultTests(numValue, normalRange);
  if (result.direction === "up" && isCritical) {
    return { ...result, severity: "critical" };
  }
  return result;
}

function handleVitaminTests(numValue: number, normalRange: string): ResultIndicator {
  const ranges = extractNumericRanges(normalRange);
  if (numValue < ranges.low) {
    return createResult("down", true, "Deficient", "abnormal");
  } else if (numValue >= ranges.low && numValue <= ranges.high) {
    return createResult("normal", false, "Sufficient", "normal");
  } else {
    return createResult("up", true, "High", "abnormal");
  }
}

function handleDiabetesTests(numValue: number, normalRange: string, parameterName?: string): ResultIndicator {
  if (parameterName?.includes("HbA1c")) {
    if (numValue < 5.7) return createResult("normal", false, "Normal", "normal");
    if (numValue <= 6.4) return createResult("normal", false, "Prediabetes", "borderline");
    return createResult("up", true, "Diabetes", "critical");
  }
  return handleDefaultTests(numValue, normalRange);
}

// ==================== YOUR EXISTING FUNCTIONS ====================

function handleDefaultTests(numValue: number, normalRange: string, patientContext?: any): ResultIndicator {
  const cleanedRange = cleanRangeString(normalRange);
  const result =
    tryMultipleRangesWithLabels(cleanedRange, numValue) ||
    tryGenderAgeSpecificRanges(cleanedRange, numValue, patientContext) ||
    trySimpleRange(cleanedRange, numValue) ||
    tryComparativeRanges(cleanedRange, numValue) ||
    createResult("normal", false, "", "normal");
  return result;
}

function createResult(
  direction: "up" | "down" | "normal",
  showArrow: boolean,
  label: string,
  severity: "normal" | "borderline" | "abnormal" | "critical"
): ResultIndicator {
  const severityStyles = {
    normal: { color: "#16a34a" },
    borderline: { color: "#ca8a04" },
    abnormal: { color: "#dc2626" },
    critical: { color: "#7f1d1d", fontWeight: "bold" }
  };

  const arrow = direction === "up" ? "↑" : direction === "down" ? "↓" : "";
  const style = severityStyles[severity];
  const isOutOfRange = severity === "abnormal" || severity === "critical";

  return {
    direction,
    showArrow,
    arrow,
    isOutOfRange,
    arrowStyle: showArrow ? { fontSize: 5, ...style } : undefined,
    valueStyle: { color: "#000000" },
    label: label || (isOutOfRange ? "Abnormal" : "Normal"),
    severity
  };
}

// ==================== ADD YOUR EXISTING HELPER FUNCTIONS HERE ====================

// Copy all your existing functions here:
// cleanRangeString, tryMultipleRangesWithLabels, tryGenderAgeSpecificRanges, 
// trySimpleRange, tryComparativeRanges, splitRangeParts, extractLabelAndNumeric, 
// getSeverityLevel

function cleanRangeString(range: string): string {
  return range
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/[–—]/g, "-")
    .replace(/\s*(U\/mL|mg\/dL|g\/dL|ng\/mL|pg\/mL|IU\/mL|mIU\/mL|μIU\/mL|AU\/mL|S\/CO|ratio|%|mEq\/L|mg\/L|pg\/dL|μg\/dL|ng\/dL|U\/L|mm\/hr|cells\/µL|\/hpf|×10\^9\/L|×10\^12\/L|fL|pg|sec|min|mmHg|mg\/24h|mEq\/24h|µg\/24h)\s*/gi, " ")
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s*to\s*/gi, ' - ')
    .replace(/\s+/g, " ")
    .trim();
}

function tryMultipleRangesWithLabels(range: string, value: number): ResultIndicator | null {
  const parts = splitRangeParts(range);
  for (const part of parts) {
    const { numericPart, label } = extractLabelAndNumeric(part);
    const rangeMatch = numericPart.match(/([\d.]+)\s*-\s*([\d.]+)/);
    if (rangeMatch) {
      const low = parseFloat(rangeMatch[1]);
      const high = parseFloat(rangeMatch[2]);
      if (value >= low && value <= high) {
        const severity = getSeverityLevel(label, value, low, high);
        return createResult("normal", false, label, severity);
      }
    }
    // "< x"  → sirf HIGH abnormal
    const lessMatch = numericPart.match(/<=\s*([\d.]+)/) || numericPart.match(/<\s*([\d.]+)/);
    if (lessMatch && value > parseFloat(lessMatch[1])) {
      const severity = getSeverityLevel(label || "High", value);
      return createResult("up", true, label || "High", severity);
    }

    // "> x" → sirf LOW abnormal
    const greaterMatch = numericPart.match(/>=\s*([\d.]+)/) || numericPart.match(/>\s*([\d.]+)/);
    if (greaterMatch && value < parseFloat(greaterMatch[1])) {
      const severity = getSeverityLevel(label || "Low", value);
      return createResult("down", true, label || "Low", severity);
    }

  }
  return null;
}

function tryGenderAgeSpecificRanges(range: string, value: number, context?: any): ResultIndicator | null {
  if (!context?.gender) return null;
  const parts = splitRangeParts(range);
  const genderKey = context.gender.toLowerCase();
  for (const part of parts) {
    const genderMatch = part.match(new RegExp(`(${genderKey}):?\\s*([\\d.-]+)`, 'i'));
    if (genderMatch) {
      const numericPart = genderMatch[2];
      const rangeMatch = numericPart.match(/([\d.]+)\s*-\s*([\d.]+)/);
      if (rangeMatch) {
        const low = parseFloat(rangeMatch[1]);
        const high = parseFloat(rangeMatch[2]);
        if (value < low) return createResult("down", true, "Low", "abnormal");
        if (value > high) return createResult("up", true, "High", "abnormal");
        return createResult("normal", false, "Normal", "normal");
      }
    }
  }
  return null;
}

function trySimpleRange(range: string, value: number): ResultIndicator | null {
  const simpleRange = range.match(/([\d.]+)\s*-\s*([\d.]+)/);
  if (simpleRange) {
    const low = parseFloat(simpleRange[1]);
    const high = parseFloat(simpleRange[2]);
    if (value < low) return createResult("down", true, "Low", "abnormal");
    if (value > high) return createResult("up", true, "High", "abnormal");
    return createResult("normal", false, "Normal", "normal");
  }
  return null;
}

function tryComparativeRanges(range: string, value: number): ResultIndicator | null {
  const lessThan = range.match(/<=\s*([\d.]+)/) || range.match(/<\s*([\d.]+)/);
  if (lessThan && value > parseFloat(lessThan[1])) {
    return createResult("up", true, "High", "abnormal");
  }
  const greaterThan = range.match(/>=\s*([\d.]+)/) || range.match(/>\s*([\d.]+)/);
  if (greaterThan && value < parseFloat(greaterThan[1])) {
    return createResult("down", true, "Low", "abnormal");
  }
  return null;
}

function splitRangeParts(range: string): string[] {
  return range.split(/[,;|/]|\.\s/).map(part => part.trim()).filter(part => part);
}

function extractLabelAndNumeric(part: string): { numericPart: string; label: string } {
  const parenthesesMatch = part.match(/([^(]+)\s*\(([^)]+)\)/);
  if (parenthesesMatch) {
    return { numericPart: parenthesesMatch[1].trim(), label: parenthesesMatch[2].trim() };
  }
  const colonMatch = part.match(/([^:]+):\s*(.+)/);
  if (colonMatch) {
    return { numericPart: colonMatch[2].trim(), label: colonMatch[1].trim() };
  }
  return { numericPart: part, label: "" };
}

function getSeverityLevel(label: string, value?: number, low?: number, high?: number): "normal" | "borderline" | "abnormal" | "critical" {
  const labelLower = label.toLowerCase();
  if (labelLower.includes('critical') || labelLower.includes('toxic') || labelLower.includes('septic') || labelLower.includes('severe') || labelLower.includes('diabetes')) {
    return "critical";
  }
  if (labelLower.includes('borderline') || labelLower.includes('equivocal') || labelLower.includes('indeterminate') || labelLower.includes('prediabetes')) {
    return "borderline";
  }
  if (labelLower.includes('deficient') || labelLower.includes('insufficient') || labelLower.includes('elevated') || labelLower.includes('high') || labelLower.includes('low') || labelLower.includes('positive') || labelLower.includes('abnormal')) {
    return "abnormal";
  }
  if (labelLower.includes('normal') || labelLower.includes('negative') || labelLower.includes('sufficient') || labelLower.includes('adequate')) {
    return "normal";
  }
  return "normal";
}