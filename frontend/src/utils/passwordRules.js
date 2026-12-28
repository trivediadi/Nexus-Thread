export const USERNAME_PATTERN = /^[a-z0-9_]+$/;

export const PASSWORD_RULES = [
  {
    key: 'length',
    label: 'At least 8 characters',
    errorLabel: 'at least 8 characters',
    test: (pw) => pw.length >= 8,
  },
  {
    key: 'upper',
    label: 'One uppercase letter (A-Z)',
    errorLabel: 'one uppercase letter (A-Z)',
    test: (pw) => /[A-Z]/.test(pw),
  },
  {
    key: 'lower',
    label: 'One lowercase letter (a-z)',
    errorLabel: 'one lowercase letter (a-z)',
    test: (pw) => /[a-z]/.test(pw),
  },
  {
    key: 'number',
    label: 'One number (0-9)',
    errorLabel: 'one number (0-9)',
    test: (pw) => /\d/.test(pw),
  },
  {
    key: 'special',
    label: 'One special character (!@#$...)',
    errorLabel: 'one special character (!@#$...)',
    test: (pw) => /[^A-Za-z0-9\s]/.test(pw),
  },
];

/**
 * Validates a password against byte-length and complexity requirements.
 * Returns an error message string if invalid, or null if valid.
 */
export function validatePassword(password) {
  if (new TextEncoder().encode(password).length > 72) {
    return 'Password must be 72 bytes or fewer.';
  }

  const missingRules = PASSWORD_RULES.filter((rule) => !rule.test(password)).map(
    (rule) => rule.errorLabel
  );

  if (missingRules.length > 0) {
    return `Password must contain ${missingRules.join(', ')}.`;
  }

  return null;
}
