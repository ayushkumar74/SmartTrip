import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

// In-memory and disk preview buffer for testing and verification
const previewSentEmails = [];
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const scratchDir = path.resolve(__dirname, '../../../scratch');
const previewFilePath = path.join(scratchDir, 'dev-email-delivery.json');

function saveToDisk(record) {
  try {
    if (!fs.existsSync(scratchDir)) {
      fs.mkdirSync(scratchDir, { recursive: true });
    }
    let list = [];
    if (fs.existsSync(previewFilePath)) {
      try {
        list = JSON.parse(fs.readFileSync(previewFilePath, 'utf8'));
      } catch {
        list = [];
      }
    }
    list.unshift(record);
    if (list.length > 50) list.pop();
    fs.writeFileSync(previewFilePath, JSON.stringify(list, null, 2), 'utf8');
  } catch {}
}

function loadFromDisk() {
  try {
    if (fs.existsSync(previewFilePath)) {
      return JSON.parse(fs.readFileSync(previewFilePath, 'utf8'));
    }
  } catch {}
  return [];
}

/**
 * Returns true if real SMTP credentials are fully configured.
 */
export function isSmtpConfigured() {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export function classifySmtpError(error) {
  const code = String(error?.code || '').toUpperCase();
  const command = String(error?.command || '').toUpperCase();
  const message = String(error?.message || '').toUpperCase();
  const responseCode = Number(error?.responseCode);

  if (code === 'EAUTH' || command === 'AUTH' || responseCode === 535) return 'authentication';
  if (/TLS|SSL|CERTIFICATE/.test(code) || /TLS|SSL|CERTIFICATE/.test(message)) return 'tls';
  if (/TIME.?OUT|ESOCKETTIMEDOUT/.test(code) || /TIMED OUT|TIME.?OUT/.test(message)) return 'timeout';
  if (responseCode >= 500 && ['MAIL', 'RCPT', 'DATA'].includes(command)) return 'smtp_rejection';
  if (/CONNECTION|ECONN|ENOTFOUND|EHOSTUNREACH|ESOCKET/.test(code)) return 'connection';
  return 'unknown';
}

/**
 * Creates and caches the Nodemailer transporter instance.
 */
let transporterInstance = null;

function getTransporter() {
  if (transporterInstance) {
    return transporterInstance;
  }

  if (isSmtpConfigured()) {
    transporterInstance = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT) || 587,
      secure: env.SMTP_SECURE === 'true' || Number(env.SMTP_PORT) === 465,
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 6000,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  return transporterInstance;
}

/**
 * Sends an email using configured SMTP or development preview buffer.
 * @param {Object} options { to, subject, html, text }
 * @returns {Promise<Object>} Delivery result metadata
 */
export async function sendEmail({ to, subject, html, text }) {
  const from = env.SMTP_FROM || 'SmartTrip <noreply@smarttrip.com>';
  const normalizedTo = to.toLowerCase().trim();
  const smtpDeliveryEnabled = isSmtpConfigured() && process.env.SMARTTRIP_EMAIL_PREVIEW_ONLY !== 'true';

  // Always record into preview buffer for testing/auditing
  const emailRecord = {
    to: normalizedTo,
    from,
    subject,
    text,
    html,
    sentAt: new Date().toISOString(),
    deliveredVia: smtpDeliveryEnabled ? 'smtp' : 'preview',
  };

  previewSentEmails.unshift(emailRecord);
  if (previewSentEmails.length > 50) {
    previewSentEmails.pop();
  }
  saveToDisk(emailRecord);

  if (smtpDeliveryEnabled) {
    const transporter = getTransporter();
    try {
      const info = await transporter.sendMail({
        from,
        to: normalizedTo,
        subject,
        text,
        html,
      });

      return {
        success: true,
        messageId: info.messageId,
        provider: 'smtp',
      };
    } catch (smtpError) {
      const category = classifySmtpError(smtpError);
      console.error('[Email Delivery Failure]', {
        category,
        code: smtpError.code || null,
        command: smtpError.command || null,
        responseCode: smtpError.responseCode || null,
      });

      if (env.NODE_ENV === 'development' && env.OTP_PROVIDER === 'dev') {
        console.warn(`[Email Delivery Fallback] SMTP unavailable (${category}); using development preview delivery.`);
        console.log(`\n============================================================`);
        console.log(`📨 [SMARTTRIP EMAIL SERVICE — DEV FALLBACK PREVIEW]`);
        console.log(`To:      ${normalizedTo}`);
        console.log(`Subject: ${subject}`);
        console.log(`Preview: ${text}`);
        console.log(`============================================================\n`);
        return {
          success: true,
          messageId: `preview-fallback-${Date.now()}`,
          provider: 'preview-fallback',
          fallbackUsed: true,
        };
      }

      const deliveryError = new Error(`Email delivery failed (${category}). Please try again later.`);
      deliveryError.statusCode = 502;
      deliveryError.deliveryCategory = category;
      throw deliveryError;
    }
  }

  // Development preview when SMTP is unavailable or explicitly disabled for safe tests
  console.log(`\n============================================================`);
  console.log(`📨 [SMARTTRIP EMAIL SERVICE — DEV PREVIEW]`);
  console.log(`To:      ${normalizedTo}`);
  console.log(`Subject: ${subject}`);
  console.log(`Preview: ${text}`);
  if (!isSmtpConfigured()) {
    console.log(`Notice:  Configure SMTP_HOST, SMTP_USER, SMTP_PASS in backend/.env for real delivery.`);
  }
  console.log(`============================================================\n`);

  return {
    success: true,
    messageId: `preview-${Date.now()}`,
    provider: 'preview',
  };
}

/**
 * Sends a 6-digit registration verification OTP email.
 */
export async function sendRegistrationOtpEmail(to, otp) {
  const subject = `${otp} is your SmartTrip registration code`;
  const text = `Welcome to SmartTrip!\n\nYour one-time email verification code is: ${otp}\n\nThis code will expire in 10 minutes. If you did not create a SmartTrip account, please disregard this email.`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 900; color: #2563eb; letter-spacing: -0.5px;">SmartTrip</span>
      </div>
      <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 12px; text-align: center;">Verify your email address</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 24px; text-align: center;">
        Thank you for starting your journey with SmartTrip. Enter the 6-digit verification code below to activate your account.
      </p>
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1e293b; font-family: monospace;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0; text-align: center;">
        This code is valid for 10 minutes and can only be used once. Never share your verification code with anyone.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
}

/**
 * Sends a 6-digit login verification OTP email.
 */
export async function sendLoginOtpEmail(to, otp) {
  const subject = `${otp} is your SmartTrip login code`;
  const text = `SmartTrip Login Verification\n\nYour one-time login code is: ${otp}\n\nThis code will expire in 5 minutes. If you did not attempt to sign in to SmartTrip, someone else may have entered your password. Please secure your account.`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 900; color: #2563eb; letter-spacing: -0.5px;">SmartTrip</span>
      </div>
      <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 12px; text-align: center;">Login Verification Code</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 24px; text-align: center;">
        A sign-in attempt was initiated for your SmartTrip account. Use the code below to complete authentication.
      </p>
      <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1d4ed8; font-family: monospace;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0; text-align: center;">
        This code expires in 5 minutes. If you did not make this request, we recommend changing your password immediately.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
}

/**
 * Sends a 6-digit email change verification OTP email.
 */
export async function sendEmailChangeOtpEmail(to, otp) {
  const subject = `${otp} is your SmartTrip email verification code`;
  const text = `SmartTrip Email Update Verification\n\nUse this one-time code to confirm updating your account email to ${to}: ${otp}\n\nThis code will expire in 5 minutes. If you did not request this change, your existing email remains unchanged.`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 540px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 900; color: #2563eb; letter-spacing: -0.5px;">SmartTrip</span>
      </div>
      <h2 style="font-size: 20px; font-weight: 700; color: #0f172a; margin: 0 0 12px; text-align: center;">Confirm Email Address Change</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 24px; text-align: center;">
        Enter this 6-digit verification code in your SmartTrip profile to confirm your new email address. Your current email will not change until verified.
      </p>
      <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #1d4ed8; font-family: monospace;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0; text-align: center;">
        This code expires in 5 minutes and can only be used once. Never share your verification code with anyone.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
}

/**
 * Sends a booking confirmation email for flight, hotel, or package reservations.
 */
export async function sendBookingConfirmationEmail({
  to,
  recipientName,
  bookingReference,
  bookingType,
  totalAmount,
  currency = 'INR',
  summary = '',
}) {
  const subject = `Booking Confirmed: ${bookingReference} — SmartTrip`;
  const text = `Dear ${recipientName || 'Traveler'},\n\nYour ${bookingType} reservation (${bookingReference}) has been confirmed!\nTotal Paid: ${currency} ${totalAmount}\n${summary}\n\nThank you for choosing SmartTrip. Safe travels!`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 24px; font-weight: 900; color: #2563eb; letter-spacing: -0.5px;">SmartTrip</span>
      </div>
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px; text-align: center; margin-bottom: 20px;">
        <span style="font-size: 14px; font-weight: 700; color: #15803d;">✓ Booking Confirmed & Ticket Issued</span>
      </div>
      <h2 style="font-size: 18px; font-weight: 700; color: #0f172a; margin: 0 0 8px;">Hello ${recipientName || 'Traveler'},</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 16px;">
        Your reservation has been confirmed. Below are your booking details:
      </p>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong style="color: #64748b; font-size: 13px;">Booking Ref:</strong>
          <span style="font-weight: 700; color: #0f172a; font-family: monospace;">${bookingReference}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong style="color: #64748b; font-size: 13px;">Category:</strong>
          <span style="font-weight: 600; color: #0f172a;">${bookingType}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong style="color: #64748b; font-size: 13px;">Total Paid:</strong>
          <span style="font-weight: 700; color: #2563eb;">${currency} ${totalAmount}</span>
        </div>
        ${summary ? `<div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #334155;">${summary}</div>` : ''}
      </div>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0; text-align: center;">
        View, download, or manage your reservation anytime in your SmartTrip dashboard under My Trips.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
}

/**
 * Test helper to inspect the most recently sent email for an identifier.
 */
export function getLatestEmailFor(email) {
  const normalized = email.toLowerCase().trim();
  const memoryMatch = previewSentEmails.find((e) => e.to === normalized);
  if (memoryMatch) return memoryMatch;

  const diskRecords = loadFromDisk();
  return diskRecords.find((e) => e.to === normalized) || null;
}

/**
 * Test helper to clear preview buffer.
 */
export function clearPreviewBuffer() {
  previewSentEmails.length = 0;
  try {
    if (fs.existsSync(previewFilePath)) {
      fs.unlinkSync(previewFilePath);
    }
  } catch {}
}
