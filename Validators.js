/**
 * validators.js
 * Shared, strict validation rules used by Login, Signup, ForgotPassword,
 * ProfileSetup and Profile screens. Every function returns '' when the value
 * is valid, otherwise a human readable error message.
 */

// ---------------------------------------------------------------------------
// EMAIL
// ---------------------------------------------------------------------------

/** Trim + lowercase so "  Khan@Gmail.COM " and "khan@gmail.com" are the same. */
export const normalizeEmail = (value) => String(value ?? '').trim().toLowerCase();

// Strict structure: valid local part, dotted domain labels, TLD of 2-24 letters.
const EMAIL_FORMAT =
  /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/;

// Popular providers and the ONLY domains they really use.
// This is what rejects "khan@gmail.cm", "khan@gmail.con", "khan@gmail.com.pk" etc.
const KNOWN_PROVIDERS = {
  gmail: ['gmail.com'],
  googlemail: ['googlemail.com'],
  yahoo: ['yahoo.com', 'yahoo.co.uk', 'yahoo.co.in'],
  hotmail: ['hotmail.com', 'hotmail.co.uk'],
  outlook: ['outlook.com'],
  live: ['live.com'],
  icloud: ['icloud.com'],
  protonmail: ['protonmail.com'],
  proton: ['proton.me'],
};

// Common misspellings of popular domains -> suggested correction.
const TYPO_DOMAINS = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'iclod.com': 'icloud.com',
};

// Endings that are almost always typos of ".com".
const SUSPICIOUS_TLDS = ['con', 'cmo', 'ocm', 'comm', 'vom', 'xom', 'cim', 'coom'];

export function validateEmail(value) {
  const email = normalizeEmail(value);

  if (!email) return 'Email is required.';
  if (/\s/.test(email)) return 'Email cannot contain spaces.';
  if (email.length > 254) return 'Email is too long.';

  const parts = email.split('@');
  if (parts.length < 2) return 'Email must contain "@" (e.g. example123@gmail.com).';
  if (parts.length > 2) return 'Email can contain only one "@".';

  const [local, domain] = parts;
  if (!local) return 'Enter the part before "@".';
  if (!domain) return 'Enter the domain after "@" (e.g. gmail.com).';
  if (local.length > 64) return 'The part before "@" is too long.';
  if (email.includes('..')) return 'Email cannot contain consecutive dots.';
  if (!EMAIL_FORMAT.test(email)) return 'Enter a valid email, e.g. example123@gmail.com';

  // Typo of a popular domain (gmial.com ...)
  if (TYPO_DOMAINS[domain]) return `Did you mean ${local}@${TYPO_DOMAINS[domain]}?`;

  // Popular provider with a wrong ending (gmail.cm, gmail.co ...)
  const provider = domain.split('.')[0];
  if (KNOWN_PROVIDERS[provider] && !KNOWN_PROVIDERS[provider].includes(domain)) {
    return `Did you mean ${local}@${KNOWN_PROVIDERS[provider][0]}?`;
  }

  // Any domain ending with a typical ".com" typo
  const tld = domain.split('.').pop();
  if (SUSPICIOUS_TLDS.includes(tld)) return 'This email ending looks incorrect. Please check it.';

  return '';
}

// ---------------------------------------------------------------------------
// PASSWORD (strict rules apply on Signup and Change Password only;
// Login only checks "not empty" so existing accounts can still sign in)
// ---------------------------------------------------------------------------

const COMMON_PASSWORDS = [
  'password', 'password1', '12345678', '123456789', 'qwerty123',
  'iloveyou', 'admin123', 'welcome1', 'abc12345', 'password123',
];

/** Returns the checklist shown live under the password field. */
export function getPasswordChecks(password = '') {
  return [
    { key: 'len', label: 'At least 8 characters', ok: password.length >= 8 },
    { key: 'upper', label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(password) },
    { key: 'lower', label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(password) },
    { key: 'digit', label: 'One number (0-9)', ok: /\d/.test(password) },
    { key: 'special', label: 'One special character (@ # $ ! ...)', ok: /[^A-Za-z0-9\s]/.test(password) },
    { key: 'space', label: 'No spaces', ok: !/\s/.test(password) },
  ];
}

export function validatePassword(password, email = '') {
  if (!password) return 'Password is required.';

  const failed = getPasswordChecks(password).find((c) => !c.ok);
  if (failed) return `Password rule not met: ${failed.label}.`;

  if (password.length > 64) return 'Password cannot be longer than 64 characters.';

  // Password must not contain the name part of the user's email
  const local = normalizeEmail(email).split('@')[0];
  if (local.length >= 3 && password.toLowerCase().includes(local)) {
    return 'Password must not contain your email name.';
  }

  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    return 'This password is too common. Choose a stronger one.';
  }
  return '';
}

export function validateConfirmPassword(password, confirm) {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return '';
}

// ---------------------------------------------------------------------------
// USERNAME + HEALTH CONDITIONS
// ---------------------------------------------------------------------------

export function validateUsername(value) {
  const name = String(value ?? '').trim();
  if (!name) return 'Username is required.';
  if (name.length < 3) return 'Username must be at least 3 characters.';
  if (name.length > 20) return 'Username cannot be longer than 20 characters.';
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) {
    return 'Use letters, numbers and underscore only. Must start with a letter.';
  }
  return '';
}

/** At least one condition; "normal" can never be combined with another one. */
export function validateConditions(list) {
  if (!Array.isArray(list) || list.length === 0) return 'Please select at least one option.';
  if (list.includes('normal') && list.length > 1) return 'Normal cannot be combined with other conditions.';
  return '';
}

// ---------------------------------------------------------------------------
// FIREBASE ERROR CODES -> { field, message }
// "field" tells the screen where to show the red warning.
// ---------------------------------------------------------------------------

export function mapAuthError(code) {
  switch (code) {
    case 'auth/email-already-in-use':
      return { field: 'email', message: 'This email is already registered. Try logging in.' };
    case 'auth/invalid-email':
      return { field: 'email', message: 'Enter a valid email address.' };
    case 'auth/weak-password':
      return { field: 'password', message: 'Password is too weak. Follow the rules below.' };
    // Newer Firebase versions return invalid-credential for BOTH wrong email and
    // wrong password (to prevent account guessing), so we show one generic message.
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
      return { field: 'form', message: 'Incorrect email or password.' };
    case 'auth/user-disabled':
      return { field: 'form', message: 'This account has been disabled.' };
    case 'auth/too-many-requests':
      return { field: 'form', message: 'Too many attempts. Please wait a few minutes and try again.' };
    case 'auth/network-request-failed':
      return { field: 'form', message: 'No internet connection. Check your network and try again.' };
    case 'auth/requires-recent-login':
      return { field: 'form', message: 'For security, please log in again and retry.' };
    default:
      return { field: 'form', message: 'Something went wrong. Please try again.' };
  }
}