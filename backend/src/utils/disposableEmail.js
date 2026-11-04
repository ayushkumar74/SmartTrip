/**
 * Disposable Email Detection Utility
 * Blocks throwaway, temporary, and disposable email domains during user registration.
 */

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamailblock.com',
  'grr.la',
  'sharklasers.com',
  'yopmail.com',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'getairmail.com',
  'dispostable.com',
  'fakemailgenerator.com',
  'generator.email',
  'maildrop.cc',
  'nada.ltd',
  'inboxkitten.com',
  'mytemp.email',
  'mohmal.com',
  'crazymailing.com',
  'dropmail.me',
  'armyspy.com',
  'cuvox.de',
  'dayrep.com',
  'fleckens.hu',
  'gustr.com',
  'jourrapide.com',
  'rhyta.com',
  'superrito.com',
  'teleworm.us',
  'tinypaste.com',
]);

/**
 * Checks if an email address belongs to a known disposable email provider.
 * @param {string} email
 * @returns {boolean} True if email is disposable, false otherwise.
 */
export function isDisposableEmail(email) {
  if (!email || typeof email !== 'string') {
    return false;
  }

  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2) {
    return false;
  }

  const domain = parts[1];
  return DISPOSABLE_DOMAINS.has(domain);
}

/**
 * Validates an email address and throws if it belongs to a disposable email provider.
 * @param {string} email
 * @throws {Error} If disposable
 */
export function assertNotDisposableEmail(email) {
  if (isDisposableEmail(email)) {
    const error = new Error('Disposable or temporary email addresses are not permitted.');
    error.statusCode = 400;
    throw error;
  }
}
