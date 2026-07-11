/**
 * Normalizes Indian phone number inputs to E.164 standard (+91XXXXXXXXXX)
 * Handles inputs like:
 * - 9876543210 -> +919876543210
 * - +919876543210 -> +919876543210
 * - 919876543210 -> +919876543210
 * - 9876-543-210 -> +919876543210
 */
export function normalizePhoneNumber(input: string): string {
  // Strip all non-numeric characters (keep plus sign if it is at the start)
  const isPlus = input.trim().startsWith('+');
  let cleaned = input.replace(/[^\d]/g, '');

  if (isPlus) {
    cleaned = '+' + cleaned;
  }

  // If it starts with +91 and has 13 characters, it is already normalized
  if (cleaned.startsWith('+91') && cleaned.length === 13) {
    return cleaned;
  }

  // If it starts with 91 and has 12 digits, prepend +
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+${cleaned}`;
  }

  // If it has 10 digits, prepend +91 (standard Indian format assumption)
  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }

  // Return cleaned digits (or whatever format is present) for validation
  return cleaned;
}

/**
 * Validates if the phone number matches the E.164 standard.
 */
export function isValidPhoneNumber(phone: string): boolean {
  // Matches + followed by country code and digits (e.g. +919876543210)
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
}
