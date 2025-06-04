export const TEST_NAME_ALIASES: Record<string, string[]> = {
  cbc: ["blood cp", "complete blood count", "cbc", "complete picture", "hemogram"],
  lft: ["liver function test", "lft"],
  rft: ["renal function test", "rft", "kidney test"],
  glucose: ["sugar", "blood sugar", "glucose"],
  hb: ["hemoglobin", "hb"],
  "blood urea": ["urea", "blood urea"],
};

export function normalizeTestName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "");
}

export function getCanonicalTestName(name: string): string {
  const normalized = normalizeTestName(name);

  for (const [canonical, aliases] of Object.entries(TEST_NAME_ALIASES)) {
    if (aliases.some((alias) => normalizeTestName(alias) === normalized)) {
      return canonical;
    }
  }

  return normalized;
}
