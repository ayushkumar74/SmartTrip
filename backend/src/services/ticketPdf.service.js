import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PDFDocument from 'pdfkit';
import { drawSmartTripLogoPdf } from '../utils/brandIdentity.js';
import {
  buildBookingDocumentData,
  formatDateTimeHuman,
  formatMoneyText,
} from '../utils/bookingDocumentData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AIRLINE_ASSETS_DIR = path.resolve(__dirname, '../../../frontend/public/images/airlines');

function getLocalAirlinePngPath(airlineCode, flightNumber) {
  const raw = String(airlineCode || flightNumber?.match(/^[A-Za-z0-9]{2}/)?.[0] || '').trim().toUpperCase();
  const code = raw === 'UK' ? 'AI' : raw;
  if (!code) return null;
  const candidate = path.join(AIRLINE_ASSETS_DIR, `${code}.png`);
  return fs.existsSync(candidate) ? candidate : null;
}

const COLORS = {
  navy: '#0b1c40',
  blue: '#1d4ed8',
  sky: '#0284c7',
  ink: '#0f172a',
  slate: '#475569',
  muted: '#64748b',
  border: '#cbd5e1',
  lightBg: '#f8fafc',
  tintBlue: '#eff6ff',
  greenText: '#15803d',
  greenBg: '#f0fdf4',
  amberText: '#92400e',
  amberBg: '#fffbeb',
  white: '#ffffff',
};

/**
 * Normalizes characters not covered by PDFKit built-in Type1 WinAnsi fonts
 * (e.g., Unicode Rupee ₹ U+20B9 -> INR) so no glyph renders as superscript/garbled.
 */
function sanitizePdfText(value) {
  return String(value ?? '')
    .replace(/\u20B9\s*/g, 'INR ')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function ensureSpace(doc, requiredHeight) {
  const bottomLimit = doc.page.height - doc.page.margins.bottom;
  if (doc.y + requiredHeight > bottomLimit) {
    doc.addPage();
  }
}

function drawSectionHeading(doc, title) {
  ensureSpace(doc, 40);
  doc
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .fillColor(COLORS.blue)
    .text(title.toUpperCase(), doc.page.margins.left, doc.y);
  const y = doc.y + 3;
  doc
    .moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.width - doc.page.margins.right, y)
    .lineWidth(0.8)
    .strokeColor(COLORS.border)
    .stroke();
  doc.y = y + 8;
}

/**
 * Generates an authoritative, printable SmartTrip PDF e-ticket / booking voucher buffer
 * directly from the persisted booking object.
 */
export async function generateBookingTicketPdf(booking) {
  const data = buildBookingDocumentData(booking);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 40,
      info: {
        Title: `SmartTrip Booking ${data.bookingReference}`,
        Author: 'SmartTrip Travel Platform',
        Subject: `${data.bookingType} Confirmation & Itinerary`,
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const left = doc.page.margins.left;

    // ── 1. Branded Header Banner ───────────────────────────────────────────────
    doc.roundedRect(left, 34, contentWidth, 68, 8).fill(COLORS.navy);
    drawSmartTripLogoPdf(doc, left + 14, 48, 34);

    doc
      .font('Helvetica-Bold')
      .fontSize(17)
      .fillColor(COLORS.white)
      .text('SmartTrip', left + 56, 46, { continued: false });

    const subtitleText = data.flight
      ? 'FLIGHT BOOKING CONFIRMATION & E-TICKET ITINERARY'
      : data.hotel
        ? 'HOTEL RESERVATION VOUCHER'
        : 'HOLIDAY PACKAGE CONFIRMATION';

    doc
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor('#93c5fd')
      .text(subtitleText, left + 56, 68);

    // Status pill & Booking Ref at right of header
    const statusFill = data.bookingStatus === 'CONFIRMED' ? '#16a34a' : '#d97706';
    doc.roundedRect(left + contentWidth - 154, 44, 140, 20, 10).fill(statusFill);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(COLORS.white)
      .text(`STATUS: ${data.bookingStatus}`, left + contentWidth - 154, 50, {
        width: 140,
        align: 'center',
      });

    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#cbd5e1')
      .text(`Ref: ${data.bookingReference}`, left + contentWidth - 154, 70, {
        width: 140,
        align: 'right',
      });

    doc.y = 114;

    // ── 2. Honest Mode / Airline Issuance Banner ───────────────────────────────
    const noticeBg = data.isSimulated ? COLORS.amberBg : COLORS.greenBg;
    const noticeBorder = data.isSimulated ? '#fcd34d' : '#86efac';
    const noticeText = data.isSimulated ? COLORS.amberText : COLORS.greenText;
    const noticeCopy = data.isSimulated
      ? 'SANDBOX BOOKING CONFIRMATION: Simulated test itinerary generated with zero real charge. Not an airline-issued ticket; no airline PNR assigned.'
      : 'AIRLINE TICKET CONFIRMED: Valid reservation backed by live provider confirmation.';

    doc.roundedRect(left, doc.y, contentWidth, 30, 6).fillAndStroke(noticeBg, noticeBorder);
    doc
      .font('Helvetica-Bold')
      .fontSize(8.2)
      .fillColor(noticeText)
      .text(noticeCopy, left + 10, doc.y + 9, { width: contentWidth - 20 });

    doc.y += 42;

    // ── 3. Reference & PNR Strip ───────────────────────────────────────────────
    doc.roundedRect(left, doc.y, contentWidth, 50, 6).fillAndStroke(COLORS.lightBg, COLORS.border);
    const colW = contentWidth / 4;
    const metaCols = [
      { label: 'BOOKING REFERENCE', value: data.bookingReference },
      { label: 'BOOKING DATE', value: data.bookingDate.date },
      {
        label: data.isSimulated ? 'AIRLINE PNR' : 'AIRLINE PNR / LOCATOR',
        value: data.providerPnr || 'Not issued (Simulated)',
      },
      {
        label: data.isSimulated ? 'SANDBOX TICKET REF' : 'E-TICKET NUMBER',
        value: data.airlineTicketNumber || data.internalTicketRef || 'Unavailable',
      },
    ];

    const stripY = doc.y;
    metaCols.forEach((col, i) => {
      const cx = left + 10 + i * colW;
      doc.font('Helvetica-Bold').fontSize(7.2).fillColor(COLORS.muted).text(col.label, cx, stripY + 9, { width: colW - 14 });
      doc.font('Helvetica-Bold').fontSize(8.8).fillColor(COLORS.ink).text(col.value, cx, stripY + 22, { width: colW - 14 });
    });

    doc.y = stripY + 64;

    // ── 4. Itinerary Section ───────────────────────────────────────────────────
    if (data.flight) {
      drawSectionHeading(doc, 'Flight Itinerary');

      for (const seg of data.segments) {
        ensureSpace(doc, 110);
        const cardY = doc.y;
        doc.roundedRect(left, cardY, contentWidth, 94, 6).fillAndStroke(COLORS.white, COLORS.border);

        // Segment header strip with local airline logo when available
        doc.roundedRect(left, cardY, contentWidth, 24, 6).fill(COLORS.tintBlue);
        const airlinePngPath = getLocalAirlinePngPath(seg.airlineCode, seg.flightNumber);
        let segTitleX = left + 12;
        if (airlinePngPath) {
          try {
            doc.roundedRect(left + 8, cardY + 3, 24, 18, 3).fillAndStroke(COLORS.white, '#dbeafe');
            doc.image(airlinePngPath, left + 10, cardY + 4.5, { fit: [20, 15], align: 'center', valign: 'center' });
            segTitleX = left + 38;
          } catch {
            // Fall back cleanly to text if image decode fails
          }
        }
        doc
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor(COLORS.navy)
          .text(
            `${seg.airline}  •  ${seg.flightNumber}   (${(data.flight.cabinClass || 'ECONOMY').replace(/_/g, ' ')})`,
            segTitleX,
            cardY + 7,
            { width: contentWidth - (segTitleX - left) - 155 }
          );

        if (data.flight.fareClass) {
          doc
            .font('Helvetica-Bold')
            .fontSize(8)
            .fillColor(COLORS.blue)
            .text(`FARE: ${String(data.flight.fareClass).toUpperCase()}`, left + contentWidth - 150, cardY + 7, {
              width: 138,
              align: 'right',
            });
        }

        const depDt = formatDateTimeHuman(seg.departureTime);
        const arrDt = formatDateTimeHuman(seg.arrivalTime);
        const segTop = cardY + 32;

        // Departure column
        doc.font('Helvetica-Bold').fontSize(15).fillColor(COLORS.ink).text(depDt.time, left + 14, segTop);
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(COLORS.blue)
          .text(`${seg.departureAirport} — ${seg.departureCity}`, left + 14, segTop + 18, { width: 185 });
        doc
          .font('Helvetica')
          .fontSize(7.8)
          .fillColor(COLORS.slate)
          .text(
            [seg.departureAirportName, seg.departureTerminal ? `Terminal ${seg.departureTerminal}` : null, depDt.date]
              .filter(Boolean)
              .join(' • '),
            left + 14,
            segTop + 32,
            { width: 185 }
          );

        // Center duration/stops column
        const midX = left + 205;
        doc
          .font('Helvetica-Bold')
          .fontSize(8.5)
          .fillColor(COLORS.ink)
          .text(seg.duration || '--', midX, segTop + 4, { width: 110, align: 'center' });
        doc
          .moveTo(midX + 12, segTop + 20)
          .lineTo(midX + 98, segTop + 20)
          .lineWidth(1)
          .strokeColor(COLORS.blue)
          .stroke();
        doc
          .font('Helvetica-Bold')
          .fontSize(7.8)
          .fillColor(COLORS.sky)
          .text(seg.layoverNote || 'Non-stop', midX, segTop + 26, { width: 110, align: 'center' });

        // Arrival column
        const arrX = left + contentWidth - 198;
        doc.font('Helvetica-Bold').fontSize(15).fillColor(COLORS.ink).text(arrDt.time, arrX, segTop, { width: 184, align: 'right' });
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor(COLORS.blue)
          .text(`${seg.arrivalAirport} — ${seg.arrivalCity}`, arrX, segTop + 18, { width: 184, align: 'right' });
        doc
          .font('Helvetica')
          .fontSize(7.8)
          .fillColor(COLORS.slate)
          .text(
            [seg.arrivalAirportName, seg.arrivalTerminal ? `Terminal ${seg.arrivalTerminal}` : null, arrDt.date]
              .filter(Boolean)
              .join(' • '),
            arrX,
            segTop + 32,
            { width: 184, align: 'right' }
          );

        doc.y = cardY + 104;
      }

      // Baggage & Fare Conditions Summary
      if (data.cabinAllowance || data.checkInAllowance || data.fareConditions) {
        ensureSpace(doc, 54);
        const boxY = doc.y;
        doc.roundedRect(left, boxY, contentWidth, 44, 6).fillAndStroke(COLORS.lightBg, COLORS.border);
        const bagLabel =
          data.cabinAllowance || data.checkInAllowance
            ? `Cabin: ${data.cabinAllowance || 'See fare rules'}   |   Check-in: ${data.checkInAllowance || 'See fare rules'}`
            : 'Baggage allowance governed by selected fare rules';
        doc.font('Helvetica-Bold').fontSize(8.2).fillColor(COLORS.ink).text('Baggage Allowance:', left + 12, boxY + 9);
        doc.font('Helvetica').fontSize(8.2).fillColor(COLORS.slate).text(bagLabel, left + 115, boxY + 9, { width: contentWidth - 130 });

        if (data.fareConditions?.cancellationFee || data.fareConditions?.dateChangeFee) {
          const rulesStr = sanitizePdfText(
            `Cancellation: ${data.fareConditions.cancellationFee || 'As per airline policy'} | Date Change: ${data.fareConditions.dateChangeFee || 'As per airline policy'}`
          );
          doc.font('Helvetica-Bold').fontSize(8.2).fillColor(COLORS.ink).text('Fare Rules:', left + 12, boxY + 24);
          doc.font('Helvetica').fontSize(8.2).fillColor(COLORS.slate).text(rulesStr, left + 115, boxY + 24, { width: contentWidth - 130 });
        }
        doc.y = boxY + 56;
      }
    } else if (data.hotel) {
      drawSectionHeading(doc, 'Hotel Reservation Details');
      ensureSpace(doc, 72);
      const hy = doc.y;
      doc.roundedRect(left, hy, contentWidth, 64, 6).fillAndStroke(COLORS.lightBg, COLORS.border);
      doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.ink).text(data.hotel.hotelName, left + 12, hy + 10);
      doc.font('Helvetica').fontSize(8.8).fillColor(COLORS.slate).text(
        `Room: ${data.hotel.roomType}  •  Check-in: ${formatDateTimeHuman(data.hotel.checkIn).date}  •  Check-out: ${formatDateTimeHuman(data.hotel.checkOut).date}  •  Guests: ${data.hotel.guests}`,
        left + 12,
        hy + 30,
        { width: contentWidth - 24 }
      );
      doc.y = hy + 76;
    } else if (data.pkg) {
      drawSectionHeading(doc, 'Holiday Package Details');
      ensureSpace(doc, 72);
      const py = doc.y;
      doc.roundedRect(left, py, contentWidth, 64, 6).fillAndStroke(COLORS.lightBg, COLORS.border);
      doc.font('Helvetica-Bold').fontSize(11).fillColor(COLORS.ink).text(data.pkg.packageName, left + 12, py + 10);
      doc.font('Helvetica').fontSize(8.8).fillColor(COLORS.slate).text(
        `Destination: ${data.pkg.destination}  •  Duration: ${data.pkg.durationDays} Days  •  Travelers: ${data.pkg.travelers}`,
        left + 12,
        py + 30,
        { width: contentWidth - 24 }
      );
      doc.y = py + 76;
    }

    // ── 5. Passenger Details Table ─────────────────────────────────────────────
    drawSectionHeading(doc, 'Passenger & Extras Summary');
    ensureSpace(doc, 40 + data.passengers.length * 24);
    const tblTop = doc.y;
    doc.rect(left, tblTop, contentWidth, 22).fill(COLORS.navy);
    doc.font('Helvetica-Bold').fontSize(8).fillColor(COLORS.white);
    doc.text('#', left + 8, tblTop + 7, { width: 22 });
    doc.text('PASSENGER NAME', left + 30, tblTop + 7, { width: 175 });
    doc.text('TYPE / INFO', left + 205, tblTop + 7, { width: 95 });
    doc.text('SEAT', left + 305, tblTop + 7, { width: 55 });
    doc.text('MEAL / EXTRA BAG', left + 365, tblTop + 7, { width: contentWidth - 373 });

    let rowY = tblTop + 22;
    data.passengers.forEach((p, idx) => {
      ensureSpace(doc, 26);
      const fill = idx % 2 === 0 ? COLORS.white : COLORS.lightBg;
      doc.rect(left, rowY, contentWidth, 24).fillAndStroke(fill, '#e2e8f0');
      doc.font('Helvetica-Bold').fontSize(8.3).fillColor(COLORS.ink).text(String(p.index), left + 8, rowY + 7, { width: 22 });
      doc.text(p.fullName, left + 30, rowY + 7, { width: 175 });
      doc.font('Helvetica').fontSize(8).fillColor(COLORS.slate).text(
        [p.passengerType, p.gender].filter(Boolean).join(' • ') || 'Adult',
        left + 205,
        rowY + 7,
        { width: 95 }
      );
      doc.font('Helvetica-Bold').fontSize(8.3).fillColor(COLORS.blue).text(p.assignedSeat || 'Not assigned', left + 305, rowY + 7, { width: 55 });
      const extras = [p.meal, p.extraBaggageKg ? `+${p.extraBaggageKg}kg bag` : null].filter(Boolean).join(' • ') || 'Standard';
      doc.font('Helvetica').fontSize(8).fillColor(COLORS.slate).text(extras, left + 365, rowY + 7, { width: contentWidth - 373 });
      rowY += 24;
    });
    doc.y = rowY + 14;

    // ── 6. Fare & Payment Breakdown ────────────────────────────────────────────
    drawSectionHeading(doc, 'Fare Breakdown & Payment Details');
    ensureSpace(doc, 130);
    const fb = data.fareBreakdown;
    const fareRows = [
      ['Base Fare', formatMoneyText(fb.baseFare, fb.currency)],
      ['Taxes & Regulatory Fees', formatMoneyText(fb.taxes, fb.currency)],
    ];
    if (fb.seatCharges > 0) fareRows.push(['Seat Selection Charges', formatMoneyText(fb.seatCharges, fb.currency)]);
    if (fb.extraBaggageCharges > 0) fareRows.push(['Extra Baggage Allowance', formatMoneyText(fb.extraBaggageCharges, fb.currency)]);
    if (fb.mealCharges > 0) fareRows.push(['In-flight Meals', formatMoneyText(fb.mealCharges, fb.currency)]);
    if (fb.discount > 0) fareRows.push(['Discount Applied', `-${formatMoneyText(fb.discount, fb.currency)}`]);

    const boxStart = doc.y;
    const boxHeight = fareRows.length * 18 + 56;
    doc.roundedRect(left, boxStart, contentWidth, boxHeight, 6).fillAndStroke(COLORS.lightBg, COLORS.border);

    let fy = boxStart + 10;
    fareRows.forEach(([label, val]) => {
      doc.font('Helvetica').fontSize(8.8).fillColor(COLORS.slate).text(label, left + 14, fy);
      doc.font('Helvetica-Bold').fontSize(8.8).fillColor(COLORS.ink).text(val, left + 14, fy, { width: contentWidth - 28, align: 'right' });
      fy += 18;
    });

    doc.moveTo(left + 12, fy + 2).lineTo(left + contentWidth - 12, fy + 2).lineWidth(0.8).strokeColor(COLORS.border).stroke();
    fy += 8;
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COLORS.ink).text('TOTAL AMOUNT PAID', left + 14, fy);
    doc.font('Helvetica-Bold').fontSize(11.5).fillColor(COLORS.blue).text(data.totalPaidText, left + 14, fy - 1, { width: contentWidth - 28, align: 'right' });
    fy += 18;
    doc.font('Helvetica').fontSize(8).fillColor(COLORS.muted).text(
      `Payment Status: ${data.paymentStatus}  |  Method: ${data.paymentMethodLabel}  |  Ref: ${data.paymentReference}`,
      left + 14,
      fy,
      { width: contentWidth - 28 }
    );
    doc.y = boxStart + boxHeight + 16;

    // ── 7. Important Travel Guidance & Footer ──────────────────────────────────
    drawSectionHeading(doc, 'Important Travel Information');
    ensureSpace(doc, 76);
    const tips = [
      '• Airport Arrival: Arrive at least 2 hours prior for domestic flights and 3 hours prior for international departures.',
      '• Identification: Carry a valid original government-issued photo ID (Passport required for international travel).',
      '• Check-in Counters: Airport check-in and baggage drop close 60 minutes before scheduled departure time.',
      '• Support & Changes: Manage cancellations or download copies anytime in My Trips · support@smarttrip.com',
    ];
    doc.font('Helvetica').fontSize(8.2).fillColor(COLORS.slate);
    tips.forEach((tip) => {
      doc.text(tip, left, doc.y + 2, { width: contentWidth });
      doc.y += 4;
    });

    doc.y += 8;
    doc
      .font('Helvetica')
      .fontSize(7.6)
      .fillColor(COLORS.muted)
      .text(
        `Generated by SmartTrip • Authoritative Booking Record ${data.bookingReference}`,
        left,
        doc.y,
        { width: contentWidth, align: 'center' }
      );

    doc.end();
  });
}
