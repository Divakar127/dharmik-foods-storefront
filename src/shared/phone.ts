export function normalizePhone(value: string) {
  const digits = value.trim().replace(/[\s()-]/g, "");
  return /^\d{10}$/.test(digits) ? `+91${digits}` : digits;
}
export function validPhone(value: string) { return /^\+[1-9]\d{7,14}$/.test(normalizePhone(value)); }
