const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const isValidEmail = (email) => EMAIL_RE.test(String(email || ''));

// Returns an error message, or null when the password is acceptable
const passwordIssue = (password) => {
  const pw = String(password || '');
  if (pw.length < 8) return 'Password must be at least 8 characters long';
  if (pw.length > 128) return 'Password is too long';
  if (!/[A-Z]/.test(pw)) return 'Password must include an uppercase letter';
  if (!/[a-z]/.test(pw)) return 'Password must include a lowercase letter';
  if (!/\d/.test(pw)) return 'Password must include a number';
  return null;
};

const isValidPhone = (phone) =>
  /^\+?[0-9]{10,15}$/.test(String(phone || '').replace(/[\s-]/g, ''));

const isValidPostal = (code) => /^[A-Za-z0-9 -]{3,10}$/.test(String(code || '').trim());

const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = { isValidEmail, passwordIssue, isValidPhone, isValidPostal, escapeRegex, toInt };
