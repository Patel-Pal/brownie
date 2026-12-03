/**
 * Normalizes an Indian or international mobile number to digits with an optional leading "+".
 * Returns null when the value cannot be a valid phone number (10 to 13 digits).
 */
export function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s\-()]/g, "");
  if (!/^\+?\d{10,13}$/.test(cleaned)) return null;
  return cleaned;
}
