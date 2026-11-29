/** Store customer names as plain text, without markup or control characters. */
export function sanitizeText(value: string): string {
  return value.replace(/<[^>]*>/g, "").replace(/[\u0000-\u001f\u007f]/g, "");
}
