export function extractFirstName(displayName?: string | null): string | null {
  if (!displayName) return null;
  const trimmed = displayName.trim();
  if (!trimmed || trimmed.includes("@")) return null;
  const firstToken = trimmed.split(/\s+/)[0]?.trim();
  return firstToken || null;
}
