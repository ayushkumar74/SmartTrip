/**
 * Master SmartTrip Brand Identity Helpers for Backend HTML Emails & PDF E-Tickets.
 * Mirrors the exact geometric S+T connected-route monogram from frontend BrandLogo.jsx / favicon.svg.
 */

export const SMARTTRIP_BRAND_SVG = `<svg width="36" height="36" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" data-brand="smarttrip-st-monogram" style="display:block;">
  <rect x="1.5" y="1.5" width="29" height="29" rx="8" fill="#1d4ed8" />
  <path d="M7.2 8.75H22.2" stroke="#7dd3fc" stroke-width="3.1" stroke-linecap="round" />
  <path d="M16 8.75V24.5" stroke="#7dd3fc" stroke-width="3.1" stroke-linecap="round" />
  <path d="M22.2 12.1H12.8C10.4 12.1 9.2 13.2 9.2 14.7C9.2 16.2 10.6 17.1 13.1 17.1H18.9C21.4 17.1 22.8 18.2 22.8 19.9C22.8 21.8 21.3 23.1 18.5 23.1H10" stroke="#ffffff" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="8.6" cy="23.1" r="1.9" fill="#bae6fd" stroke="#1e40af" stroke-width="0.9" />
  <circle cx="24.3" cy="8.75" r="2.2" fill="#38bdf8" stroke="#ffffff" stroke-width="1.2" />
</svg>`;

export function getSmartTripEmailBrandHeader({ variant = 'light', badgeText = '' } = {}) {
  const isDarkSurface = variant === 'dark';
  const wordColor = isDarkSurface ? '#f8fafc' : '#0f172a';
  const accentColor = isDarkSurface ? '#38bdf8' : '#2563eb';

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td style="vertical-align:middle;padding-right:10px;">
                ${SMARTTRIP_BRAND_SVG}
              </td>
              <td style="vertical-align:middle;">
                <span style="font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:21px;font-weight:900;letter-spacing:-0.6px;color:${wordColor};line-height:1;">
                  Smart<span style="color:${accentColor};">Trip</span><span style="color:#0ea5e9;">.</span>
                </span>
                <div style="font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${isDarkSurface ? '#94a3b8' : '#64748b'};margin-top:2px;">
                  Intelligent Travel Platform
                </div>
              </td>
            </tr>
          </table>
        </td>
        ${badgeText ? `
        <td style="vertical-align:middle;text-align:right;">
          ${badgeText}
        </td>` : ''}
      </tr>
    </table>
  `;
}

/**
 * Renders the exact geometric SmartTrip S+T monogram directly via PDFKit vector paths.
 */
export function drawSmartTripLogoPdf(doc, x, y, size = 28) {
  const s = size / 32;
  doc.save();
  doc.translate(x, y);
  doc.scale(s);

  // Outer squircle badge
  doc.roundedRect(1.5, 1.5, 29, 29, 8).fill('#1d4ed8');
  doc.roundedRect(1.5, 1.5, 29, 29, 8).lineWidth(1).strokeOpacity(0.25).stroke('#ffffff');
  doc.strokeOpacity(1);

  // Architectural T beam & spine
  doc.lineCap('round').lineJoin('round').lineWidth(3.1).strokeColor('#7dd3fc');
  doc.moveTo(7.2, 8.75).lineTo(22.2, 8.75).stroke();
  doc.moveTo(16, 8.75).lineTo(16, 24.5).stroke();

  // Continuous S connected-route ribbon (cubic bezier approximation matching SVG)
  doc.lineWidth(3.1).strokeColor('#ffffff');
  doc
    .moveTo(22.2, 12.1)
    .lineTo(12.8, 12.1)
    .bezierCurveTo(10.4, 12.1, 9.2, 13.2, 9.2, 14.7)
    .bezierCurveTo(9.2, 16.2, 10.6, 17.1, 13.1, 17.1)
    .lineTo(18.9, 17.1)
    .bezierCurveTo(21.4, 17.1, 22.8, 18.2, 22.8, 19.9)
    .bezierCurveTo(22.8, 21.8, 21.3, 23.1, 18.5, 23.1)
    .lineTo(10, 23.1)
    .stroke();

  // Origin & Destination Route Terminals
  doc.circle(8.6, 23.1, 1.9).fillAndStroke('#bae6fd', '#1e40af');
  doc.lineWidth(1.2);
  doc.circle(24.3, 8.75, 2.2).fillAndStroke('#38bdf8', '#ffffff');

  doc.restore();
}
