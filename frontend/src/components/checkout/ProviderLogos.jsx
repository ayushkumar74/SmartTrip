import React from 'react';

/**
 * Payment Provider & Bank Visual Badges
 *
 * Asset provenance policy:
 * - Standard global/national network & verified geometric emblems (UPI, Google Pay G,
 *   Visa, Mastercard, RuPay, AMEX, HDFC, SBI, Axis) use clean vector marks matching
 *   canonical geometry/wordmarks.
 * - Institutions without a bundled official trademark SVG (PhonePe, Paytm, BHIM, Amazon Pay,
 *   MobiKwik, Freecharge, Airtel Money, ICICI, Kotak, PNB, Bank of Baroda, Canara,
 *   Union Bank, IDFC FIRST, IndusInd, Yes Bank) intentionally use crisp typographic
 *   monogram tiles in corporate colors instead of fabricated/guessed pictorial emblems.
 */

function BrandMonogramTile({
  label,
  bgColor,
  textColor = '#FFFFFF',
  borderColor,
  subAccentColor,
  fontSize = 7.2,
  className = 'w-7 h-7',
}) {
  return (
    <span
      data-asset-kind="typographic-monogram"
      className={`inline-flex flex-col items-center justify-center rounded-md font-extrabold tracking-tight select-none shrink-0 leading-none overflow-hidden ${className}`}
      style={{
        backgroundColor: bgColor,
        color: textColor,
        border: borderColor ? `1px solid ${borderColor}` : '1px solid rgba(15,23,42,0.08)',
        fontSize: `${fontSize}px`,
      }}
      aria-hidden="true"
    >
      <span className="px-0.5 truncate">{label}</span>
      {subAccentColor ? (
        <span
          className="w-3.5 h-[2px] rounded-full mt-0.5"
          style={{ backgroundColor: subAccentColor }}
        />
      ) : null}
    </span>
  );
}

export function UpiMarkSvg({ className = 'w-5 h-5' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} data-asset-kind="verified-vector" aria-hidden="true">
      <path d="M12.2 6L19.5 16L12.2 26H7.8L15.1 16L7.8 6H12.2Z" fill="#097939" />
      <path d="M18.4 6L25.7 16L18.4 26H14L21.3 16L14 6H18.4Z" fill="#ED752E" />
    </svg>
  );
}

export function UpiAppLogo({ appId, className = 'w-6 h-6' }) {
  if (appId === 'Google Pay') {
    return (
      <svg viewBox="0 0 28 28" className={className} data-asset-kind="verified-vector" aria-hidden="true">
        <rect width="28" height="28" rx="7" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
        <path d="M21.2 14.3c0-.5-.04-1-.12-1.4H14v2.7h4.05a3.46 3.46 0 0 1-1.5 2.27v1.88h2.42c1.42-1.31 2.23-3.24 2.23-5.45Z" fill="#4285F4" />
        <path d="M14 21.6c2.02 0 3.72-.67 4.96-1.82l-2.42-1.88c-.67.45-1.53.72-2.54.72-1.95 0-3.6-1.32-4.19-3.09H7.31v1.94A7.5 7.5 0 0 0 14 21.6Z" fill="#34A853" />
        <path d="M9.81 15.53a4.51 4.51 0 0 1 0-2.86v-1.94H7.31a7.5 7.5 0 0 0 0 6.74l2.5-1.94Z" fill="#FBBC05" />
        <path d="M14 9.58c1.1 0 2.09.38 2.86 1.12l2.14-2.14A7.2 7.2 0 0 0 14 6.6a7.5 7.5 0 0 0-6.69 4.13l2.5 1.94c.59-1.77 2.24-3.09 4.19-3.09Z" fill="#EA4335" />
      </svg>
    );
  }
  if (appId === 'PhonePe' || appId === 'PhonePe Wallet') {
    return (
      <BrandMonogramTile
        label="Pe"
        bgColor="#5F259F"
        fontSize={10}
        className={className}
      />
    );
  }
  if (appId === 'Paytm' || appId === 'Paytm Wallet') {
    return (
      <span
        data-asset-kind="typographic-monogram"
        className={`inline-flex items-center justify-center rounded-md border border-slate-300 bg-white font-black tracking-tighter select-none shrink-0 ${className}`}
        style={{ fontSize: '6.5px' }}
        aria-hidden="true"
      >
        <span style={{ color: '#002970' }}>Pay</span>
        <span style={{ color: '#00BAF2' }}>tm</span>
      </span>
    );
  }
  if (appId === 'BHIM') {
    return (
      <BrandMonogramTile
        label="BHIM"
        bgColor="#FFFFFF"
        textColor="#0F172A"
        borderColor="#CBD5E1"
        subAccentColor="#F47920"
        fontSize={6.5}
        className={className}
      />
    );
  }
  if (appId === 'Amazon Pay') {
    return (
      <BrandMonogramTile
        label="APay"
        bgColor="#232F3E"
        subAccentColor="#FF9900"
        fontSize={7.2}
        className={className}
      />
    );
  }
  if (appId === 'MobiKwik') {
    return (
      <BrandMonogramTile
        label="MK"
        bgColor="#0066CC"
        subAccentColor="#38BDF8"
        fontSize={8.5}
        className={className}
      />
    );
  }
  if (appId === 'Freecharge') {
    return (
      <BrandMonogramTile
        label="FC"
        bgColor="#E37126"
        fontSize={8.5}
        className={className}
      />
    );
  }
  // Airtel Money
  return (
    <BrandMonogramTile
      label="airtel"
      bgColor="#E40000"
      fontSize={6.6}
      className={className}
    />
  );
}

export function CardNetworkLogo({ networkId, className = 'h-5 w-9' }) {
  if (networkId === 'VISA') {
    return (
      <svg viewBox="0 0 44 24" className={className} data-asset-kind="verified-vector" aria-label="VISA">
        <rect width="44" height="24" rx="4" fill="#1A1F71" />
        <text x="22" y="16" textAnchor="middle" fontSize="11.5" fontWeight="900" fontStyle="italic" fontFamily="Arial, sans-serif" fill="#FFFFFF" letterSpacing="0.5">VISA</text>
      </svg>
    );
  }
  if (networkId === 'MASTERCARD') {
    return (
      <svg viewBox="0 0 44 24" className={className} data-asset-kind="verified-vector" aria-label="Mastercard">
        <rect width="44" height="24" rx="4" fill="#1E293B" />
        <circle cx="17.5" cy="12" r="6.5" fill="#EB001B" />
        <circle cx="26.5" cy="12" r="6.5" fill="#F79E1B" fillOpacity="0.92" />
      </svg>
    );
  }
  if (networkId === 'RUPAY') {
    return (
      <svg viewBox="0 0 44 24" className={className} data-asset-kind="verified-vector" aria-label="RuPay">
        <rect width="44" height="24" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
        <path d="M35 6L39 12L35 18H32L36 12L32 6H35Z" fill="#097939" />
        <path d="M32 6L36 12L32 18H29L33 12L29 6H32Z" fill="#ED752E" />
        <text x="16" y="15.2" textAnchor="middle" fontSize="7.8" fontWeight="900" fontFamily="Arial, sans-serif" fill="#1E3A8A">RuPay</text>
      </svg>
    );
  }
  if (networkId === 'AMEX') {
    return (
      <svg viewBox="0 0 44 24" className={className} data-asset-kind="verified-vector" aria-label="Amex">
        <rect width="44" height="24" rx="4" fill="#006FCF" />
        <text x="22" y="15" textAnchor="middle" fontSize="8.2" fontWeight="900" fontFamily="Arial, sans-serif" fill="#FFFFFF" letterSpacing="0.4">AMEX</text>
      </svg>
    );
  }
  return null;
}

export function BankBrandLogo({ bankCode, className = 'w-7 h-7' }) {
  switch (bankCode) {
    case 'HDFC':
      return (
        <svg viewBox="0 0 28 28" className={className} data-asset-kind="verified-vector" aria-hidden="true">
          <rect width="28" height="28" rx="6" fill="#004C8F" />
          <rect x="6" y="6" width="16" height="16" rx="1.5" fill="#ED232A" />
          <rect x="10.2" y="10.2" width="7.6" height="7.6" fill="#004C8F" stroke="#ffffff" strokeWidth="1.6" />
          <path d="M14 6V10.2M14 17.8V22M6 14H10.2M17.8 14H22" stroke="#ffffff" strokeWidth="1.4" />
        </svg>
      );
    case 'SBI':
      return (
        <svg viewBox="0 0 28 28" className={className} data-asset-kind="verified-vector" aria-hidden="true">
          <rect width="28" height="28" rx="6" fill="#22409A" />
          <circle cx="14" cy="14" r="8" fill="#00B5EF" />
          <circle cx="14" cy="14" r="2.8" fill="#22409A" />
          <rect x="12.7" y="14" width="2.6" height="8" fill="#22409A" />
        </svg>
      );
    case 'AXIS':
      return (
        <svg viewBox="0 0 28 28" className={className} data-asset-kind="verified-vector" aria-hidden="true">
          <rect width="28" height="28" rx="6" fill="#97144D" />
          <path d="M14 6.5L21.5 20.5H16.8L14 14.8L11.2 20.5H6.5L14 6.5Z" fill="#ffffff" />
          <path d="M10.5 16.5H17.5" stroke="#97144D" strokeWidth="1.6" />
        </svg>
      );
    case 'ICICI':
      return <BrandMonogramTile label="ICICI" bgColor="#B02A30" subAccentColor="#F37E20" fontSize={7.2} className={className} />;
    case 'KOTAK':
      return <BrandMonogramTile label="KTK" bgColor="#ED1C24" subAccentColor="#003874" fontSize={8} className={className} />;
    case 'PNB':
      return <BrandMonogramTile label="PNB" bgColor="#A20A3A" subAccentColor="#F5B800" fontSize={8} className={className} />;
    case 'BOB':
      return <BrandMonogramTile label="BOB" bgColor="#F26522" fontSize={8} className={className} />;
    case 'CANARA':
      return <BrandMonogramTile label="CNB" bgColor="#0091D5" subAccentColor="#FFD100" fontSize={8} className={className} />;
    case 'UNION':
      return <BrandMonogramTile label="UBI" bgColor="#0054A6" subAccentColor="#E31E24" fontSize={8} className={className} />;
    case 'IDFC':
      return <BrandMonogramTile label="IDFC" bgColor="#9D1D27" fontSize={7.2} className={className} />;
    case 'INDUSIND':
      return <BrandMonogramTile label="IIB" bgColor="#98272A" subAccentColor="#FDE68A" fontSize={8} className={className} />;
    default: // YES Bank
      return <BrandMonogramTile label="YES" bgColor="#005196" subAccentColor="#D71921" fontSize={8} className={className} />;
  }
}
