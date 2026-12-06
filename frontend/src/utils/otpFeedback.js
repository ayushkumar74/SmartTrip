export function formatOtpErrorMessage(
  rawMessage,
  fallback = 'Incorrect verification code. Please try again.'
) {
  const msg = String(rawMessage || '').trim();
  if (!msg) return fallback;
  if (/^Invalid or expired OTP$/i.test(msg)) {
    return 'Incorrect or expired verification code. Please try again or request a new code.';
  }
  if (/^Invalid OTP\b/i.test(msg)) {
    return msg.replace(/^Invalid OTP\.?\s*/i, 'Incorrect verification code. ').trim();
  }
  return msg;
}
