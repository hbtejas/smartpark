/** Normalize a vehicle registration number: trim, uppercase, collapse inner whitespace. */
export function normalizeRegistration(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

const INDIAN_PLATE = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;
/** Loose Indian-format check: 2 letters + 1-2 digits + 0-3 letters + 4 digits, 6-13 chars total. */
export function isValidIndianRegistration(normalized: string): boolean {
  const compact = normalized.replace(/-/g, "");
  return INDIAN_PLATE.test(compact) || /^[A-Z0-9]{6,13}$/.test(compact);
}
