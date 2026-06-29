/**
 * Validation helper functions for form fields.
 * Each validator returns an error string on failure, or null on success.
 */

/**
 * Check that a value is not empty.
 * @param {string} value - The field value.
 * @param {string} fieldName - Human-readable field name for the error message.
 * @returns {string|null} Error message or null.
 */
export function validateRequired(value, fieldName) {
  if (!value || !value.trim()) {
    return `${fieldName} is required`;
  }
  return null;
}

/**
 * Validate a username: minimum 3 characters, alphanumeric + underscore only.
 * @param {string} value - The username value.
 * @returns {string|null} Error message or null.
 */
export function validateUsername(value) {
  if (!value || !value.trim()) {
    return 'Username is required';
  }
  if (value.trim().length < 3) {
    return 'Username must be at least 3 characters';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(value.trim())) {
    return 'Username can only contain letters, numbers, and underscores';
  }
  return null;
}

/**
 * Validate a password: minimum 8 characters, must contain uppercase, lowercase,
 * digit, and special character.
 * @param {string} value - The password value.
 * @returns {string|null} Error message or null.
 */
export function validatePassword(value) {
  if (!value) {
    return 'Password is required';
  }
  if (value.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (!/[A-Z]/.test(value)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/[a-z]/.test(value)) {
    return 'Password must contain at least one lowercase letter';
  }
  if (!/[0-9]/.test(value)) {
    return 'Password must contain at least one digit';
  }
  if (!/[^a-zA-Z0-9]/.test(value)) {
    return 'Password must contain at least one special character';
  }
  return null;
}

/**
 * Validate an Aadhaar number: exactly 12 digits.
 * @param {string} value - The Aadhaar value.
 * @returns {string|null} Error message or null.
 */
export function validateAadhaar(value) {
  if (!value || !value.trim()) {
    return 'Aadhaar number is required';
  }
  if (!/^\d{12}$/.test(value.trim())) {
    return 'Aadhaar number must be exactly 12 digits';
  }
  return null;
}

/**
 * Validate a PAN number: 5 uppercase letters, 4 digits, 1 uppercase letter.
 * @param {string} value - The PAN value.
 * @returns {string|null} Error message or null.
 */
export function validatePAN(value) {
  if (!value || !value.trim()) {
    return 'PAN number is required';
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(value.trim())) {
    return 'PAN must be in format: ABCDE1234F (5 letters, 4 digits, 1 letter)';
  }
  return null;
}

/**
 * Validate that the confirm password matches the password.
 * @param {string} password - The original password.
 * @param {string} confirmPassword - The confirmation password.
 * @returns {string|null} Error message or null.
 */
export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return 'Please confirm your password';
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match';
  }
  return null;
}
