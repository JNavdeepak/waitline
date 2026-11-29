/** Keeps customer-entered text plain and removes control characters before UI state updates. */
export function sanitizeText(value: string): string {
  return value.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f]/g, "");
}

export function isValidPhoneInput(value: string): boolean {
  if (!/^\+?[\d\s().-]+$/.test(value.trim())) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function sanitizePhoneInput(value: string): string {
  return value.replace(/[^\d+().\s-]/g, "");
}
