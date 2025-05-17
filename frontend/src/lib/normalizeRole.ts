export function normalizeRole(role: string | { name?: string }): string {
  const raw = typeof role === "string" ? role : role?.name;
  return (raw || "").toLowerCase().trim();
}
