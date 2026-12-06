import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { getSmartTripEmailBrandHeader } from '../utils/brandIdentity.js';
import {
  buildBookingDocumentData,
  formatDateTimeHuman,
  formatMoneyText,
} from '../utils/bookingDocumentData.js';
import { generateBookingTicketPdf } from './ticketPdf.service.js';

// In-memory and disk preview buffer for testing and verification
const previewSentEmails = [];
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const scratchDir = path.resolve(__dirname, '../../../scratch');
const previewFilePath = path.join(scratchDir, 'dev-email-delivery.json');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppBaseUrl() {
  const raw = String(env.CORS_ORIGIN || 'http://localhost:5174')
    .split(',')
    .map((s) => s.trim())
    .find(Boolean);
  return (raw || 'http://localhost:5174').replace(/\/+$/, '');
}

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
    const diskRecord = {
      ...record,
      attachments: (record.attachments || []).map(({ filename, contentType, sizeBytes }) => ({
        filename,
        contentType,
        sizeBytes,
      })),
    };
    list.unshift(diskRecord);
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
 * Supports optional PDF/binary attachments.
 */
export async function sendEmail({ to, subject, html, text, attachments = [] }) {
  const from = env.SMTP_FROM || 'SmartTrip <noreply@smarttrip.com>';
  const normalizedTo = to.toLowerCase().trim();
  const smtpDeliveryEnabled = isSmtpConfigured() && process.env.SMARTTRIP_EMAIL_PREVIEW_ONLY !== 'true';

  const normalizedAttachments = (Array.isArray(attachments) ? attachments : []).map((att) => ({
    filename: att.filename,
    content: att.content,
    contentType: att.contentType || 'application/octet-stream',
    sizeBytes: Buffer.isBuffer(att.content) ? att.content.length : Buffer.byteLength(String(att.content || '')),
    buffer: Buffer.isBuffer(att.content) ? att.content : null,
  }));

  const emailRecord = {
    to: normalizedTo,
    from,
    subject,
    text,
    html,
    attachments: normalizedAttachments,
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
        attachments: normalizedAttachments.map(({ filename, content, contentType }) => ({
          filename,
          content,
          contentType,
        })),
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
        if (normalizedAttachments.length > 0) {
          console.log(`Attachments: ${normalizedAttachments.map((a) => `${a.filename} (${a.sizeBytes} bytes)`).join(', ')}`);
        }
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

  console.log(`\n============================================================`);
  console.log(`📨 [SMARTTRIP EMAIL SERVICE — DEV PREVIEW]`);
  console.log(`To:      ${normalizedTo}`);
  console.log(`Subject: ${subject}`);
  console.log(`Preview: ${text}`);
  if (normalizedAttachments.length > 0) {
    console.log(`Attachments: ${normalizedAttachments.map((a) => `${a.filename} (${a.sizeBytes} bytes)`).join(', ')}`);
  }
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
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;">
      <div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #e2e8f0;">
        ${getSmartTripEmailBrandHeader({ variant: 'light' })}
      </div>
      <h2 style="font-size:20px;font-weight:700;color:#0f172a;margin:0 0 12px;text-align:center;">Verify your email address</h2>
      <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 24px;text-align:center;">
        Thank you for starting your journey with SmartTrip. Enter the 6-digit verification code below to activate your account.
      </p>
      <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
        <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#1e293b;font-family:monospace;">${escapeHtml(otp)}</span>
      </div>
      <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;text-align:center;">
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
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;">
      <div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #e2e8f0;">
        ${getSmartTripEmailBrandHeader({ variant: 'light' })}
      </div>
      <h2 style="font-size:20px;font-weight:700;color:#0f172a;margin:0 0 12px;text-align:center;">Login Verification Code</h2>
      <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 24px;text-align:center;">
        A sign-in attempt was initiated for your SmartTrip account. Use the code below to complete authentication.
      </p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
        <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#1d4ed8;font-family:monospace;">${escapeHtml(otp)}</span>
      </div>
      <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;text-align:center;">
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
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;padding:28px 24px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;">
      <div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #e2e8f0;">
        ${getSmartTripEmailBrandHeader({ variant: 'light' })}
      </div>
      <h2 style="font-size:20px;font-weight:700;color:#0f172a;margin:0 0 12px;text-align:center;">Confirm Email Address Change</h2>
      <p style="font-size:14px;color:#475569;line-height:1.6;margin:0 0 24px;text-align:center;">
        Enter this 6-digit verification code in your SmartTrip profile to confirm your new email address. Your current email will not change until verified.
      </p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
        <span style="font-size:32px;font-weight:800;letter-spacing:8px;color:#1d4ed8;font-family:monospace;">${escapeHtml(otp)}</span>
      </div>
      <p style="font-size:12px;color:#64748b;line-height:1.5;margin:0;text-align:center;">
        This code expires in 5 minutes and can only be used once. Never share your verification code with anyone.
      </p>
    </div>
  `;

  return sendEmail({ to, subject, html, text });
}

/**
 * Builds responsive HTML booking confirmation markup and attaches the authoritative PDF e-ticket.
 */
export async function sendBookingConfirmationEmail({
  to,
  recipientName,
  booking = null,
  bookingReference,
  bookingType,
  totalAmount,
  currency = 'INR',
  summary = '',
}) {
  const effectiveBooking = booking || {
    bookingReference,
    type: bookingType || 'FLIGHT',
    status: 'CONFIRMED',
    totalAmount: Number(totalAmount || 0),
    currency,
    createdAt: new Date().toISOString(),
    passengers: recipientName ? [{ firstName: recipientName, lastName: '' }] : [],
    payments: [],
  };

  const docData = buildBookingDocumentData(effectiveBooking);
  const appBase = getAppBaseUrl();
  const manageUrl = docData.bookingId ? `${appBase}/my-trips/${docData.bookingId}` : `${appBase}/my-trips`;
  const myTripsUrl = `${appBase}/my-trips`;
  const downloadTicketUrl = docData.bookingId ? `${appBase}/my-trips/${docData.bookingId}?download=ticket` : myTripsUrl;

  let attachments = [];
  if (booking) {
    try {
      const pdfBuffer = await generateBookingTicketPdf(booking);
      attachments = [
        {
          filename: docData.filename,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ];
    } catch (pdfErr) {
      console.warn('[Booking Email PDF Generation Error]:', pdfErr.message);
    }
  }

  const primarySeg = docData.segments[0] || null;
  const routeTitle = docData.flight
    ? `${primarySeg?.departureCity || docData.flight.departureLocation} (${docData.flight.departureLocation}) → ${primarySeg?.arrivalCity || docData.flight.arrivalLocation} (${docData.flight.arrivalLocation})`
    : docData.hotel
      ? docData.hotel.hotelName
      : docData.pkg
        ? docData.pkg.packageName
        : `${docData.bookingType} Reservation`;

  const subject = `Booking Confirmed: ${docData.bookingReference} — ${routeTitle} | SmartTrip`;

  const textLines = [
    `Hello ${recipientName || 'Traveler'},`,
    '',
    docData.confirmationHeadline,
    `Booking Reference: ${docData.bookingReference}`,
    `Status: ${docData.bookingStatus}`,
    `Itinerary: ${routeTitle}`,
  ];
  if (docData.flight) {
    textLines.push(`Flight: ${primarySeg?.airline || ''} ${docData.flight.flightNumber}`);
    textLines.push(`Departure: ${formatDateTimeHuman(docData.flight.departureTime).full}`);
    textLines.push(`Arrival: ${formatDateTimeHuman(docData.flight.arrivalTime).full}`);
    textLines.push(`Passengers: ${docData.passengerCount}`);
  }
  textLines.push(`Total Paid: ${docData.totalPaidText}`);
  if (summary) textLines.push(summary);
  textLines.push('', `Manage your booking: ${manageUrl}`);
  const text = textLines.join('\n');

  const statusPillHtml = `
    <span style="display:inline-block;padding:6px 12px;border-radius:999px;font-family:Inter,Arial,sans-serif;font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;background:#16a34a;color:#ffffff;">
      ${escapeHtml(docData.bookingStatus)}
    </span>
  `;

  const itineraryHtml = docData.flight
    ? docData.segments
        .map((seg) => {
          const dep = formatDateTimeHuman(seg.departureTime);
          const arr = formatDateTimeHuman(seg.arrivalTime);
          return `
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #cbd5e1;border-radius:12px;margin-bottom:14px;background:#ffffff;border-collapse:separate;overflow:hidden;">
              <tr>
                <td colspan="3" style="background:#eff6ff;padding:12px 16px;border-bottom:1px solid #dbeafe;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td style="font-size:13px;font-weight:800;color:#0f172a;">
                        ${escapeHtml(seg.airline)} &bull; <span style="color:#1d4ed8;">${escapeHtml(seg.flightNumber)}</span>
                      </td>
                      <td align="right" style="font-size:11px;font-weight:700;color:#1e40af;text-transform:uppercase;">
                        ${escapeHtml((docData.flight.cabinClass || 'ECONOMY').replace(/_/g, ' '))}${docData.flight.fareClass ? ` &bull; ${escapeHtml(String(docData.flight.fareClass).toUpperCase())}` : ''}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td width="38%" style="padding:16px;vertical-align:top;">
                  <div style="font-size:20px;font-weight:900;color:#0f172a;line-height:1.1;">${escapeHtml(dep.time)}</div>
                  <div style="font-size:13px;font-weight:800;color:#1d4ed8;margin-top:4px;">${escapeHtml(seg.departureAirport)} &middot; ${escapeHtml(seg.departureCity)}</div>
                  ${seg.departureAirportName ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(seg.departureAirportName)}</div>` : ''}
                  ${seg.departureTerminal ? `<div style="font-size:11px;font-weight:700;color:#0284c7;margin-top:2px;">Terminal ${escapeHtml(seg.departureTerminal)}</div>` : ''}
                  <div style="font-size:11px;color:#64748b;margin-top:4px;">${escapeHtml(dep.date)}</div>
                </td>
                <td width="24%" align="center" style="padding:16px 8px;vertical-align:middle;">
                  <div style="font-size:11px;font-weight:700;color:#475569;">${escapeHtml(seg.duration || '--')}</div>
                  <div style="border-top:2px solid #93c5fd;margin:6px auto;width:85%;"></div>
                  <div style="font-size:10px;font-weight:800;color:#0284c7;text-transform:uppercase;">${escapeHtml(seg.layoverNote || 'Non-stop')}</div>
                </td>
                <td width="38%" align="right" style="padding:16px;vertical-align:top;">
                  <div style="font-size:20px;font-weight:900;color:#0f172a;line-height:1.1;">${escapeHtml(arr.time)}</div>
                  <div style="font-size:13px;font-weight:800;color:#1d4ed8;margin-top:4px;">${escapeHtml(seg.arrivalAirport)} &middot; ${escapeHtml(seg.arrivalCity)}</div>
                  ${seg.arrivalAirportName ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(seg.arrivalAirportName)}</div>` : ''}
                  ${seg.arrivalTerminal ? `<div style="font-size:11px;font-weight:700;color:#0284c7;margin-top:2px;">Terminal ${escapeHtml(seg.arrivalTerminal)}</div>` : ''}
                  <div style="font-size:11px;color:#64748b;margin-top:4px;">${escapeHtml(arr.date)}</div>
                </td>
              </tr>
            </table>
          `;
        })
        .join('')
    : docData.hotel
      ? `
        <div style="border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:14px;background:#ffffff;">
          <div style="font-size:16px;font-weight:800;color:#0f172a;">${escapeHtml(docData.hotel.hotelName)}</div>
          <div style="font-size:13px;color:#475569;margin-top:4px;">Room: ${escapeHtml(docData.hotel.roomType)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:6px;">Check-in: ${escapeHtml(formatDateTimeHuman(docData.hotel.checkIn).date)} &bull; Check-out: ${escapeHtml(formatDateTimeHuman(docData.hotel.checkOut).date)}</div>
        </div>`
      : docData.pkg
        ? `
        <div style="border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin-bottom:14px;background:#ffffff;">
          <div style="font-size:16px;font-weight:800;color:#0f172a;">${escapeHtml(docData.pkg.packageName)}</div>
          <div style="font-size:13px;color:#475569;margin-top:4px;">${escapeHtml(docData.pkg.destination)} &bull; ${escapeHtml(docData.pkg.durationDays)} Days</div>
        </div>`
        : '';

  const passengerRowsHtml = docData.passengers.length
    ? docData.passengers
        .map(
          (p) => `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:700;color:#0f172a;">
              ${escapeHtml(p.fullName)}
              <div style="font-size:11px;font-weight:500;color:#64748b;">${escapeHtml(p.passengerType)}${p.email ? ` &bull; ${escapeHtml(p.email)}` : ''}${p.mobile ? ` &bull; ${escapeHtml(p.mobile)}` : ''}</div>
            </td>
            <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;font-weight:800;color:#1d4ed8;">
              ${escapeHtml(p.assignedSeat || 'Not selected')}
            </td>
            <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#475569;">
              ${escapeHtml([p.meal, p.extraBaggageKg ? `+${p.extraBaggageKg}kg bag` : null].filter(Boolean).join(', ') || 'Standard')}
            </td>
          </tr>
        `
        )
        .join('')
    : `<tr><td colspan="3" style="padding:10px 12px;font-size:12px;color:#64748b;">Passenger details confirmed in My Trips.</td></tr>`;

  const fb = docData.fareBreakdown;
  const html = `
    <div style="background:#f1f5f9;padding:24px 12px;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;border-collapse:separate;">
        <!-- Header -->
        <tr>
          <td style="background:#0b1c40;padding:22px 24px;">
            ${getSmartTripEmailBrandHeader({ variant: 'dark', badgeText: statusPillHtml })}
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.14);font-size:12px;color:#cbd5e1;">
              Booking Ref: <strong style="color:#ffffff;font-family:monospace;font-size:13px;">${escapeHtml(docData.bookingReference)}</strong>
              &nbsp;&nbsp;&bull;&nbsp;&nbsp;
              Booked On: <strong style="color:#ffffff;">${escapeHtml(docData.bookingDate.date)}</strong>
            </div>
          </td>
        </tr>

        <!-- Mode Disclosure Banner -->
        <tr>
          <td style="padding:14px 24px 0;">
            <div style="padding:10px 14px;border-radius:10px;background:${docData.isSimulated ? '#fffbeb' : '#f0fdf4'};border:1px solid ${docData.isSimulated ? '#fcd34d' : '#bbf7d0'};font-size:12px;font-weight:700;color:${docData.isSimulated ? '#92400e' : '#15803d'};">
              ${escapeHtml(docData.confirmationHeadline)}
            </div>
          </td>
        </tr>

        <!-- Greeting & Summary Card -->
        <tr>
          <td style="padding:20px 24px 10px;">
            <h1 style="margin:0 0 6px;font-size:19px;font-weight:800;color:#0f172a;">Hello ${escapeHtml(recipientName || 'Traveler')},</h1>
            <p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#475569;">
              Your booking details${attachments.length ? ' and attached PDF e-ticket itinerary' : ''} are ready below.
            </p>

            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;border-collapse:separate;margin-bottom:18px;">
              <tr>
                <td width="50%" style="padding:12px 14px;border-bottom:1px solid #e2e8f0;">
                  <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Origin &amp; Destination</div>
                  <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(routeTitle)}</div>
                </td>
                <td width="50%" style="padding:12px 14px;border-bottom:1px solid #e2e8f0;">
                  <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Departure Date</div>
                  <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(docData.flight ? formatDateTimeHuman(docData.flight.departureTime).date : docData.bookingDate.date)}</div>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 14px;">
                  <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Airline &amp; Flight</div>
                  <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(docData.flight ? `${primarySeg?.airline || ''} ${docData.flight.flightNumber}` : docData.bookingType)}</div>
                </td>
                <td style="padding:12px 14px;">
                  <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Travelers</div>
                  <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${docData.passengerCount} Passenger${docData.passengerCount > 1 ? 's' : ''}</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Itinerary -->
        <tr>
          <td style="padding:0 24px 10px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#1d4ed8;margin-bottom:10px;">Itinerary Details</div>
            ${itineraryHtml}
            ${summary ? `<div style="margin-bottom:14px;font-size:12px;color:#475569;">${escapeHtml(summary)}</div>` : ''}
          </td>
        </tr>

        <!-- Passengers -->
        <tr>
          <td style="padding:0 24px 18px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#1d4ed8;margin-bottom:8px;">Passenger Details &amp; Selections</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e2e8f0;border-radius:10px;border-collapse:collapse;overflow:hidden;">
              <tr style="background:#f8fafc;">
                <th align="left" style="padding:9px 12px;font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">Passenger</th>
                <th align="left" style="padding:9px 12px;font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">Seat</th>
                <th align="left" style="padding:9px 12px;font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;border-bottom:1px solid #e2e8f0;">Extras</th>
              </tr>
              ${passengerRowsHtml}
            </table>
          </td>
        </tr>

        <!-- Baggage & Fare Rules -->
        ${(docData.cabinAllowance || docData.checkInAllowance || docData.fareConditions) ? `
        <tr>
          <td style="padding:0 24px 18px;">
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#1d4ed8;margin-bottom:6px;">Baggage Allowance &amp; Fare Rules</div>
              ${(docData.cabinAllowance || docData.checkInAllowance) ? `
                <div style="font-size:12px;color:#0f172a;margin-bottom:4px;">
                  <strong>Cabin:</strong> ${escapeHtml(docData.cabinAllowance || 'See fare rules')} &nbsp;&bull;&nbsp; <strong>Check-in:</strong> ${escapeHtml(docData.checkInAllowance || 'See fare rules')}
                </div>` : ''}
              ${docData.fareConditions ? `
                <div style="font-size:12px;color:#475569;">
                  Cancellation: ${escapeHtml(docData.fareConditions.cancellationFee || 'As per fare rules')} &nbsp;&bull;&nbsp; Date Change: ${escapeHtml(docData.fareConditions.dateChangeFee || 'As per fare rules')}
                </div>` : ''}
            </div>
          </td>
        </tr>` : ''}

        <!-- Fare Breakdown -->
        <tr>
          <td style="padding:0 24px 18px;">
            <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#1d4ed8;margin-bottom:8px;">Payment &amp; Fare Breakdown</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 14px;">
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#475569;">Base Fare</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(formatMoneyText(fb.baseFare, fb.currency))}</td>
              </tr>
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#475569;">Taxes &amp; Fees</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(formatMoneyText(fb.taxes, fb.currency))}</td>
              </tr>
              ${fb.seatCharges > 0 ? `
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#475569;">Seat Selection</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(formatMoneyText(fb.seatCharges, fb.currency))}</td>
              </tr>` : ''}
              ${fb.extraBaggageCharges > 0 ? `
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#475569;">Extra Baggage</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(formatMoneyText(fb.extraBaggageCharges, fb.currency))}</td>
              </tr>` : ''}
              ${fb.mealCharges > 0 ? `
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#475569;">Meals</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#0f172a;">${escapeHtml(formatMoneyText(fb.mealCharges, fb.currency))}</td>
              </tr>` : ''}
              ${fb.discount > 0 ? `
              <tr>
                <td style="padding:4px 0;font-size:12px;color:#15803d;">Discount</td>
                <td align="right" style="padding:4px 0;font-size:12px;font-weight:700;color:#15803d;">-${escapeHtml(formatMoneyText(fb.discount, fb.currency))}</td>
              </tr>` : ''}
              <tr>
                <td style="padding:10px 0 4px;border-top:1px solid #cbd5e1;font-size:14px;font-weight:800;color:#0f172a;">Total Amount Paid</td>
                <td align="right" style="padding:10px 0 4px;border-top:1px solid #cbd5e1;font-size:15px;font-weight:900;color:#1d4ed8;">${escapeHtml(docData.totalPaidText)}</td>
              </tr>
              <tr>
                <td colspan="2" style="font-size:11px;color:#64748b;padding-top:2px;">
                  Method: ${escapeHtml(docData.paymentMethodLabel)} &bull; Ref: <span style="font-family:monospace;">${escapeHtml(docData.paymentReference)}</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Action Links -->
        <tr>
          <td style="padding:0 24px 20px;" align="center">
            <a href="${escapeHtml(manageUrl)}" style="display:inline-block;padding:11px 20px;background:#2563eb;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;margin:4px;">Manage Booking</a>
            <a href="${escapeHtml(downloadTicketUrl)}" style="display:inline-block;padding:11px 20px;background:#0f172a;color:#ffffff;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;margin:4px;">Download PDF Ticket</a>
            <a href="${escapeHtml(myTripsUrl)}" style="display:inline-block;padding:11px 20px;background:#f8fafc;color:#0f172a;border:1px solid #cbd5e1;font-size:13px;font-weight:700;text-decoration:none;border-radius:10px;margin:4px;">My Trips</a>
          </td>
        </tr>

        <!-- Travel Info -->
        <tr>
          <td style="padding:0 24px 20px;">
            <div style="border-top:1px solid #e2e8f0;padding-top:14px;font-size:12px;line-height:1.6;color:#475569;">
              <strong style="color:#0f172a;">Important Travel Guidance:</strong><br/>
              &bull; Arrive at the airport 2 hours before domestic departures (3 hours for international).<br/>
              &bull; Carry a valid government photo ID (Passport required for international routes).<br/>
              &bull; Check-in counters close 60 minutes prior to scheduled departure.
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8fafc;padding:18px 24px;border-top:1px solid #e2e8f0;">
            ${getSmartTripEmailBrandHeader({ variant: 'light' })}
            <div style="margin-top:10px;font-size:11px;color:#64748b;line-height:1.5;">
              24/7 Customer Support: <a href="mailto:support@smarttrip.com" style="color:#2563eb;text-decoration:none;">support@smarttrip.com</a>
              &nbsp;&bull;&nbsp;
              <a href="${escapeHtml(manageUrl)}" style="color:#2563eb;text-decoration:none;">Manage Booking</a>
              &nbsp;&bull;&nbsp;
              <a href="${escapeHtml(myTripsUrl)}" style="color:#2563eb;text-decoration:none;">My Trips</a>
              &nbsp;&bull;&nbsp;
              <a href="${escapeHtml(downloadTicketUrl)}" style="color:#2563eb;text-decoration:none;">Download Ticket</a>
            </div>
          </td>
        </tr>
      </table>
    </div>
  `;

  return sendEmail({ to, subject, html, text, attachments });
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
