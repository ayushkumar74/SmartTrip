const DISPOSABLE_EMAIL_DOMAINS = new Set([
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

const PLACEHOLDER_EMAIL_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'test.org',
  'test.net',
  'fake.com',
  'fake.org',
  'fakeemail.com',
  'dummy.com',
  'sample.com',
  'placeholder.com',
  'invalid.com',
  'invalid.org',
  'invalid.net',
  'localhost',
  'localdomain',
  'yourdomain.com',
  'yourcompany.com',
  'domain.tld',
  'nomail.com',
  'no-reply.com',
  'noreply.com',
]);

const LOCAL_PART_REGEX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const TLD_REGEX = /^[a-z]{2,24}$/;

/**
 * Validates passenger/contact email format and rejects disposable or placeholder domains.
 * Returns `{ valid: boolean, normalized: string, reason: string | null }`.
 */
export function validateEmailAddress(rawEmail) {
  if (typeof rawEmail !== 'string') {
    return { valid: false, normalized: '', reason: 'Valid email address is required for booking updates.' };
  }

  const normalized = rawEmail.trim();
  if (!normalized) {
    return { valid: false, normalized: '', reason: 'Valid email address is required for booking updates.' };
  }

  if (normalized.length > 254 || /\s/.test(normalized)) {
    return { valid: false, normalized, reason: 'Please enter a valid email address.' };
  }

  const atIndex = normalized.indexOf('@');
  if (atIndex <= 0 || atIndex !== normalized.lastIndexOf('@')) {
    return { valid: false, normalized, reason: 'Please enter a valid email address (e.g. name@gmail.com).' };
  }

  const localPart = normalized.slice(0, atIndex);
  const domainPart = normalized.slice(atIndex + 1).toLowerCase();

  if (
    localPart.length > 64 ||
    localPart.startsWith('.') ||
    localPart.endsWith('.') ||
    localPart.includes('..') ||
    !LOCAL_PART_REGEX.test(localPart)
  ) {
    return { valid: false, normalized, reason: 'Email address contains invalid characters or consecutive dots.' };
  }

  if (
    domainPart.length < 3 ||
    domainPart.length > 253 ||
    domainPart.startsWith('.') ||
    domainPart.endsWith('.') ||
    domainPart.includes('..')
  ) {
    return { valid: false, normalized, reason: 'Please enter a valid email domain (e.g. gmail.com).' };
  }

  const labels = domainPart.split('.');
  if (labels.length < 2 || labels.some((label) => !DOMAIN_LABEL_REGEX.test(label))) {
    return { valid: false, normalized, reason: 'Please enter a valid email domain (e.g. gmail.com).' };
  }

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld)) {
    return { valid: false, normalized, reason: 'Email domain must end with a valid top-level domain (e.g. .com, .in, .org).' };
  }

  if (PLACEHOLDER_EMAIL_DOMAINS.has(domainPart)) {
    return {
      valid: false,
      normalized,
      reason: `Please use a real email address instead of placeholder domain "${domainPart}".`,
    };
  }

  if (DISPOSABLE_EMAIL_DOMAINS.has(domainPart)) {
    return {
      valid: false,
      normalized,
      reason: 'Disposable or temporary email addresses are not permitted.',
    };
  }

  return { valid: true, normalized: `${localPart}@${domainPart}`, reason: null };
}
