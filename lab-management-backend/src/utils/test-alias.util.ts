// src/utils/test-alias.util.ts

export const TEST_NAME_ALIASES: Record<string, string[]> = {
  "cbc": [
    "blood cp",
    "complete blood count",
    "cbc",
    "complete picture",
    "hemogram",
    "full blood count",
    "fbc"
  ],
  "lft": [
    "liver function test",
    "lft",
    "liver enzymes",
    "liver profile"
  ],
  "rft": [
    "renal function test",
    "rft",
    "kidney test",
    "kidney function test"
  ],
  "glucose": [
    "sugar",
    "blood sugar",
    "glucose",
    "random blood sugar",
    "rbs",
    "fasting blood sugar",
    "fbs"
  ],
  "hb": [
    "hemoglobin",
    "hb",
    "hb level",
    "hb test"
  ],
  "hcv": [
    "hepatitis c",
    "hcv",
    "anti hcv"
  ],
  "hbsag": [
    "hepatitis b",
    "hbsag",
    "hbv",
    "hbs ag"
  ],
  "hiv": [
    "hiv",
    "human immunodeficiency virus",
    "hiv test"
  ],
  "urine routine": [
    "urine test",
    "urine routine",
    "routine examination of urine",
    "r/e urine"
  ],
  "blood urea": [
    "urea",
    "blood urea",
    "serum urea"
  ],
  "creatinine": [
    "serum creatinine",
    "creatinine",
    "blood creatinine"
  ],
  "platelet count": [
    "platelet count",
    "plt count",
    "platelets"
  ],
  "widal": [
    "widal test",
    "widal",
    "typhoid test"
  ],
  "esr": [
    "esr",
    "erythrocyte sedimentation rate"
  ],
  "crp": [
    "crp",
    "c reactive protein"
  ]
};

export function normalizeTestName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
}

export function getCanonicalTestName(name: string): string {
  const normalized = normalizeTestName(name);

  for (const [canonical, aliases] of Object.entries(TEST_NAME_ALIASES)) {
    if (aliases.some(alias => normalizeTestName(alias) === normalized)) {
      return canonical;
    }
  }

  return normalized; // fallback to normalized name
}
