/**
 * Masking helper functions for sensitive identifiers.
 * Shows only the last few characters for record identification.
 */

/**
 * Mask an Aadhaar number, showing only the last 4 digits.
 * @param {string|null|undefined} number - The raw Aadhaar number.
 * @returns {string} Masked string in format '****-****-XXXX' or '—' if empty.
 */
export function maskAadhaar(number) {
  if (!number) {
    return '—';
  }
  const cleaned = String(number).replace(/\D/g, '');
  if (cleaned.length < 4) {
    return '—';
  }
  const last4 = cleaned.slice(-4);
  return `****-****-${last4}`;
}

/**
 * Mask a PAN number, showing only the last 4 characters.
 * @param {string|null|undefined} number - The raw PAN number.
 * @returns {string} Masked string in format '******XXXX' or '—' if empty.
 */
export function maskPAN(number) {
  if (!number) {
    return '—';
  }
  const str = String(number).trim();
  if (str.length < 4) {
    return '—';
  }
  const last4 = str.slice(-4);
  return `******${last4}`;
}
