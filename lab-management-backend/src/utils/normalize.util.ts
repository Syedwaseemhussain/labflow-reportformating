// src/utils/normalize.util.ts
export function normalizeTestName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
}
