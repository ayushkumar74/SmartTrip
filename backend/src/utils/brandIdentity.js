/**
 * Master SmartTrip Brand Identity Helpers for Backend HTML Emails & PDF E-Tickets.
 * Mirrors the approved SmartTrip wordmark and standalone icon from BrandLogo.jsx / favicon.svg.
 */

export const SMARTTRIP_BRAND_SVG = `<svg width="36" height="36" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" data-brand="smarttrip-icon" style="display:block;">
  <defs>
    <linearGradient id="st-em-icon-bg" x1="4" y1="56" x2="60" y2="8" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6B00F5" />
      <stop offset="50%" stop-color="#3F19E0" />
      <stop offset="100%" stop-color="#0256FF" />
    </linearGradient>
    <linearGradient id="st-em-icon-cyan" x1="20" y1="62" x2="60" y2="34" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#06B6D4" />
      <stop offset="100%" stop-color="#00D4FF" />
    </linearGradient>
    <linearGradient id="st-em-icon-pin" x1="22" y1="16" x2="22" y2="46" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFB319" />
      <stop offset="100%" stop-color="#FF8800" />
    </linearGradient>
  </defs>
  <rect x="3" y="3" width="58" height="58" rx="16" fill="url(#st-em-icon-bg)" />
  <path d="M18 61 C41 59 55 50 61 34 L61 45 C61 53.8 53.8 61 45 61 Z" fill="url(#st-em-icon-cyan)" />
  <path d="M23 44 C32 45 41 40 44 31" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-opacity="0.88" stroke-dasharray="1 4.2" fill="none" />
  <path d="M22 15 C15.4 15 10 20.2 10 26.8 C10 35.5 22 47 22 47 C22 47 34 35.5 34 26.8 C34 20.2 28.6 15 22 15 Z" fill="url(#st-em-icon-pin)" />
  <circle cx="22" cy="26.2" r="4.6" fill="#23167C" />
  <g transform="translate(46, 20) rotate(-30)">
    <path d="M-12 0 L-6 -1.8 L-0.5 -11.5 L3.2 -11.5 L1 -1.8 L9 -1.5 L11.5 -4.8 L13.5 -4.8 L12.2 0 L13.5 4.8 L11.5 4.8 L9 1.5 L1 1.8 L3.2 11.5 L-0.5 11.5 L-6 1.8 Z" fill="#FFFFFF" />
  </g>
</svg>`;

export function getSmartTripEmailWordmarkSvg(variant = 'light') {
  const isDarkSurface = variant === 'dark';
  const uid = isDarkSurface ? 'st-em-dark' : 'st-em-light';
  const smartFill = isDarkSurface ? '#F8FAFC' : '#042163';

  return `<svg width="176" height="46" viewBox="0 0 448 118" fill="none" xmlns="http://www.w3.org/2000/svg" data-brand="smarttrip-wordmark" style="display:block;">
    <defs>
      <linearGradient id="${uid}-pill" x1="246" y1="98" x2="432" y2="10" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#6B00F5" />
        <stop offset="48%" stop-color="#3B19DF" />
        <stop offset="100%" stop-color="#0258FF" />
      </linearGradient>
      <linearGradient id="${uid}-swoosh" x1="34" y1="102" x2="195" y2="92" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${isDarkSurface ? '#38BDF8' : '#00B4FF'}" />
        <stop offset="55%" stop-color="${isDarkSurface ? '#0EA5E9' : '#0066FF'}" />
        <stop offset="100%" stop-color="${isDarkSurface ? '#0284C7' : '#043DB5'}" />
      </linearGradient>
      <linearGradient id="${uid}-cyan" x1="286" y1="107" x2="434" y2="46" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#06B6D4" />
        <stop offset="55%" stop-color="#00D2FF" />
        <stop offset="100%" stop-color="#0EA5E9" />
      </linearGradient>
      <linearGradient id="${uid}-pin" x1="345" y1="14.5" x2="345" y2="42.2" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFB217" />
        <stop offset="100%" stop-color="#FF8600" />
      </linearGradient>
      <clipPath id="${uid}-clip">
        <path d="M277 15 L418 4 C434 3 442 14 438 30 L426 82 C422 98 411 108 393 108 L259 105 C243 104 236 94 240 78 L252 33 C255 21 264 16 277 15 Z" />
      </clipPath>
    </defs>
    <g transform="translate(8, 2)">
      <g transform="matrix(1, 0, -0.19, 1, 12, 0)" fill="${smartFill}">
        <path d="M47.8 23.8 C42.8 20.4 35.8 18.4 28.0 18.4 C15.2 18.4 6.8 25.4 6.8 35.2 C6.8 43.8 13.0 48.4 23.6 51.3 L29.2 52.8 C34.5 54.3 37.0 56.2 37.0 59.3 C37.0 63.0 32.8 65.4 26.6 65.4 C19.4 65.4 13.9 62.8 9.2 58.8 L2.0 68.3 C8.4 74.1 17.2 77.2 27.0 77.2 C41.4 77.2 50.8 70.1 50.8 58.8 C50.8 49.8 44.8 45.1 33.6 42.1 L28.0 40.6 C22.6 39.1 20.5 37.2 20.5 34.4 C20.5 31.2 24.0 29.2 29.2 29.2 C35.0 29.2 39.4 31.1 43.0 34.0 Z" />
        <path d="M54.0 35.2 L66.2 35.2 L66.2 40.3 C69.2 36.1 74.2 33.9 80.4 33.9 C86.8 33.9 91.8 36.8 94.4 41.7 C97.9 36.7 103.5 33.9 110.0 33.9 C120.0 33.9 126.4 40.6 126.4 51.9 L126.4 76.0 L113.2 76.0 L113.2 54.2 C113.2 48.0 109.8 44.8 105.0 44.8 C99.8 44.8 96.6 48.6 96.6 54.9 L96.6 76.0 L83.6 76.0 L83.6 54.2 C83.6 48.0 80.2 44.8 75.4 44.8 C70.2 44.8 66.8 48.6 66.8 54.9 L66.8 76.0 L54.0 76.0 Z" />
        <path d="M151.8 33.9 C144.0 33.9 137.8 36.4 133.8 39.6 L139.0 48.4 C142.2 45.8 146.4 44.2 150.8 44.2 C156.2 44.2 159.4 46.5 159.4 50.8 L159.4 51.9 L149.6 51.9 C137.4 51.9 130.8 57.3 130.8 65.6 C130.8 71.8 135.6 76.0 143.2 76.0 L145.6 76.0 L148.8 66.2 C145.3 66.2 143.4 64.7 143.4 62.4 C143.4 59.8 145.7 58.2 150.4 58.2 L159.4 58.2 L159.4 76.0 L172.0 76.0 L172.0 51.1 C172.0 39.4 164.6 33.9 151.8 33.9 Z" />
        <path d="M177.2 35.2 L189.6 35.2 L189.6 41.8 C192.4 36.4 197.2 33.9 203.0 33.9 C204.8 33.9 206.4 34.3 207.7 34.8 L204.8 46.6 C203.2 46.0 201.5 45.6 199.6 45.6 C193.6 45.6 190.4 49.8 190.4 57.2 L190.4 76.0 L177.2 76.0 Z" />
        <path d="M210.4 23.0 L223.2 19.6 L223.2 35.2 L232.2 35.2 L232.2 45.2 L223.2 45.2 L223.2 60.4 C223.2 64.0 225.1 65.6 228.6 65.6 C230.3 65.6 231.9 65.2 233.1 64.6 L234.4 74.2 C231.5 75.5 227.9 76.2 224.0 76.2 C214.4 76.2 210.4 70.9 210.4 61.0 L210.4 45.2 L204.2 45.2 L204.2 35.2 L210.4 35.2 Z" />
      </g>
      <path d="M147.2 57.2 L140.0 76.6 L148.5 71.9 L156.8 75.6 Z" fill="#FF9604" />
    </g>
    <path d="M34 102 C80 85 145 82 195 92 C145 88 84 93 34 102 Z" fill="url(#${uid}-swoosh)" />
    <g transform="translate(8, 2)">
      <g clip-path="url(#${uid}-clip)">
        <rect x="234" y="-6" width="214" height="122" fill="url(#${uid}-pill)" />
        <path d="M262 106 C348 106 395 96 432 34 L444 112 L262 112 Z" fill="#007BFF" fill-opacity="0.88" />
        <path d="M286 107 C364 106 404 94 434 46 L440 112 L286 112 Z" fill="url(#${uid}-cyan)" />
        <path d="M254 101 C344 101 392 90 430 28 L422 -10 L234 -2 Z" fill="url(#${uid}-pill)" />
        <g transform="matrix(1, 0, -0.19, 1, 272, 0)" fill="#FFFFFF">
          <path d="M3.0 27.6 L48.8 27.6 L46.4 39.0 L30.8 39.0 L23.6 79.4 L10.2 79.4 L17.4 39.0 L0.8 39.0 Z" />
          <path d="M44.2 41.6 L56.6 41.6 L56.6 48.2 C59.6 42.9 64.4 40.4 70.2 40.4 C72.0 40.4 73.7 40.8 75.0 41.4 L72.0 52.9 C70.5 52.3 68.7 52.0 66.8 52.0 C60.7 52.0 57.3 56.1 57.3 63.6 L57.3 79.4 L44.2 79.4 Z" />
          <path d="M78.6 41.6 L92.0 41.6 L92.0 79.4 L78.6 79.4 Z" />
          <path d="M100.6 41.6 L113.0 41.6 L113.0 46.5 C116.0 42.2 121.0 40.0 127.4 40.0 C138.2 40.0 146.0 48.1 146.0 60.5 C146.0 72.9 138.2 80.6 127.0 80.6 C121.0 80.6 116.3 78.4 113.6 74.3 L113.6 92.2 L100.6 92.2 Z M123.0 51.0 C117.1 51.0 113.2 54.9 113.2 60.5 C113.2 66.1 117.1 70.0 123.0 70.0 C128.9 70.0 132.6 66.1 132.6 60.5 C132.6 54.9 128.9 51.0 123.0 51.0 Z" />
        </g>
        <path d="M356 35 C370 37 386 35 397 26" stroke="rgba(255,255,255,0.44)" stroke-width="1.35" stroke-linecap="round" fill="none" />
        <path d="M345 14.5 C339.1 14.5 334.4 19.2 334.4 25.0 C334.4 32.5 345 42.2 345 42.2 C345 42.2 355.6 32.5 355.6 25.0 C355.6 19.2 350.9 14.5 345 14.5 Z" fill="url(#${uid}-pin)" />
        <circle cx="345" cy="24.5" r="3.9" fill="#22177A" />
        <g transform="translate(406, 21) rotate(-25)">
          <path d="M-14 0 L-7 -1.9 L-0.8 -12.6 L3.2 -12.6 L0.8 -1.9 L10 -1.6 L13.2 -5.2 L15.5 -5.2 L13.8 0 L15.5 5.2 L13.2 5.2 L10 1.6 L0.8 1.9 L3.2 12.6 L-0.8 12.6 L-7 1.9 Z" fill="#FFFFFF" />
        </g>
      </g>
    </g>
  </svg>`;
}

export function getSmartTripEmailBrandHeader({ variant = 'light', badgeText = '' } = {}) {
  const isDarkSurface = variant === 'dark';

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;">
          <div>
            ${getSmartTripEmailWordmarkSvg(variant)}
            <div style="font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:${isDarkSurface ? '#94a3b8' : '#64748b'};margin-top:4px;padding-left:2px;">
              Intelligent Travel Platform
            </div>
          </div>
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
 * Renders the approved SmartTrip standalone emblem directly via PDFKit vector paths.
 */
export function drawSmartTripLogoPdf(doc, x, y, size = 28) {
  const s = size / 64;
  doc.save();
  doc.translate(x, y);
  doc.scale(s);

  // Rounded badge with purple-to-electric-blue linear gradient
  const grad = doc.linearGradient(4, 56, 60, 8);
  grad.stop(0, '#6B00F5').stop(0.5, '#3F19E0').stop(1, '#0256FF');
  doc.roundedRect(3, 3, 58, 58, 16).fill(grad);

  // Subtle white border frame
  doc.roundedRect(3.5, 3.5, 57, 57, 15.5).lineWidth(1.2).strokeOpacity(0.32).stroke('#FFFFFF');
  doc.strokeOpacity(1);

  // Lower-right cyan wave accent clipped to rounded squircle corner
  doc.save();
  doc.roundedRect(3, 3, 58, 58, 16).clip();
  doc.moveTo(18, 62).bezierCurveTo(41, 60, 55, 51, 62, 34).lineTo(62, 62).closePath().fill('#00D4FF');
  doc.restore();

  // Dotted curved flight trail
  doc
    .lineCap('round')
    .lineWidth(2.6)
    .strokeColor('#FFFFFF')
    .strokeOpacity(0.9)
    .dash(1, { space: 4 })
    .moveTo(23, 44)
    .bezierCurveTo(32, 45, 41, 40, 44, 31)
    .stroke();
  doc.undash().strokeOpacity(1);

  // Orange Location Pin
  doc
    .moveTo(22, 15)
    .bezierCurveTo(15.4, 15, 10, 20.2, 10, 26.8)
    .bezierCurveTo(10, 35.5, 22, 47, 22, 47)
    .bezierCurveTo(22, 47, 34, 35.5, 34, 26.8)
    .bezierCurveTo(34, 20.2, 28.6, 15, 22, 15)
    .closePath()
    .fill('#FF9604');
  doc.circle(22, 26.2, 4.6).fill('#23167C');

  // Crisp White Airplane Silhouette
  doc.save();
  doc.translate(46, 20).rotate(-30);
  doc
    .moveTo(-12, 0)
    .lineTo(-6, -1.8)
    .lineTo(-0.5, -11.5)
    .lineTo(3.2, -11.5)
    .lineTo(1, -1.8)
    .lineTo(9, -1.5)
    .lineTo(11.5, -4.8)
    .lineTo(13.5, -4.8)
    .lineTo(12.2, 0)
    .lineTo(13.5, 4.8)
    .lineTo(11.5, 4.8)
    .lineTo(9, 1.5)
    .lineTo(1, 1.8)
    .lineTo(3.2, 11.5)
    .lineTo(-0.5, 11.5)
    .lineTo(-6, 1.8)
    .closePath()
    .fill('#FFFFFF');
  doc.restore();

  doc.restore();
}
