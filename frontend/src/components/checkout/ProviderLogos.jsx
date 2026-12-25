import React, { useState } from 'react';

/**
 * Payment Provider & Bank Brand Components
 *
 * Uses locally hosted, verified official vector/PNG brand assets under /images/payments/
 * with accessible alt text, contrast-safe white framing for dark/light mode compatibility,
 * and clean neutral text fallback when any unmapped code is rendered.
 */

const UPI_APP_ASSETS = {
  'Google Pay': {
    src: '/images/payments/upi-gpay.svg',
    alt: 'Google Pay',
    boxClass: 'h-7 w-12 px-1.5 py-1',
  },
  'PhonePe': {
    src: '/images/payments/upi-phonepe-icon.svg',
    alt: 'PhonePe',
    boxClass: 'h-7 w-7 p-0.5 rounded-full',
    unframedCircle: true,
  },
  'PhonePe Wallet': {
    src: '/images/payments/upi-phonepe-icon.svg',
    alt: 'PhonePe Wallet',
    boxClass: 'h-8 w-8 p-0.5 rounded-full',
    unframedCircle: true,
  },
  'Paytm': {
    src: '/images/payments/upi-paytm.svg',
    alt: 'Paytm',
    boxClass: 'h-7 w-12 px-1.5 py-1',
  },
  'Paytm Wallet': {
    src: '/images/payments/upi-paytm.svg',
    alt: 'Paytm Wallet',
    boxClass: 'h-8 w-14 px-2 py-1.5',
  },
  'BHIM': {
    src: '/images/payments/upi-bhim.svg',
    alt: 'BHIM UPI',
    boxClass: 'h-7 w-12 px-1.5 py-1',
  },
  'Amazon Pay': {
    src: '/images/payments/wallet-amazonpay.svg',
    alt: 'Amazon Pay',
    boxClass: 'h-8 w-16 px-2 py-1.5',
  },
  'MobiKwik': {
    src: '/images/payments/wallet-mobikwik.svg',
    alt: 'MobiKwik',
    boxClass: 'h-8 w-16 px-1.5 py-1.5',
  },
  'Freecharge': {
    src: '/images/payments/wallet-freecharge.svg',
    alt: 'Freecharge',
    boxClass: 'h-8 w-16 px-1.5 py-1',
  },
  'Airtel Money': {
    src: '/images/payments/wallet-airtel.svg',
    alt: 'Airtel Money',
    boxClass: 'h-8 w-16 px-1.5 py-1.5',
  },
};

const CARD_NETWORK_ASSETS = {
  VISA: {
    src: '/images/payments/card-visa.svg',
    alt: 'Visa',
    boxClass: 'h-5 w-10 px-1 py-0.5',
  },
  MASTERCARD: {
    src: '/images/payments/card-mastercard.svg',
    alt: 'Mastercard',
    boxClass: 'h-5 w-9 px-1 py-0.5',
  },
  RUPAY: {
    src: '/images/payments/card-rupay.svg',
    alt: 'RuPay',
    boxClass: 'h-5 w-11 px-1 py-0.5',
  },
  AMEX: {
    src: '/images/payments/card-amex.svg',
    alt: 'American Express',
    boxClass: 'h-5 w-7 p-0.5',
  },
};

const BANK_ASSETS = {
  HDFC: { src: '/images/payments/bank-hdfc.svg', alt: 'HDFC Bank' },
  ICICI: { src: '/images/payments/bank-icici.svg', alt: 'ICICI Bank' },
  SBI: { src: '/images/payments/bank-sbi.svg', alt: 'State Bank of India' },
  AXIS: { src: '/images/payments/bank-axis.svg', alt: 'Axis Bank' },
  KOTAK: { src: '/images/payments/bank-kotak.svg', alt: 'Kotak Mahindra Bank' },
  PNB: { src: '/images/payments/bank-pnb.svg', alt: 'Punjab National Bank' },
  BOB: { src: '/images/payments/bank-bob.png', alt: 'Bank of Baroda' },
  CANARA: { src: '/images/payments/bank-canara.svg', alt: 'Canara Bank' },
  UNION: { src: '/images/payments/bank-union.svg', alt: 'Union Bank of India' },
  IDFC: { src: '/images/payments/bank-idfc.svg', alt: 'IDFC FIRST Bank' },
  INDUSIND: { src: '/images/payments/bank-indusind.svg', alt: 'IndusInd Bank' },
  YES: { src: '/images/payments/bank-yes.svg', alt: 'Yes Bank' },
};

function NeutralFallbackBadge({ label, className = '' }) {
  return (
    <span
      data-asset-kind="neutral-text-fallback"
      className={`inline-flex items-center justify-center rounded-md border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-[10px] tracking-tight px-1.5 py-0.5 shrink-0 select-none ${className}`}
    >
      {label}
    </span>
  );
}

function ProviderAssetImage({ src, alt, fallbackLabel, className = '', unframedCircle = false }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return <NeutralFallbackBadge label={fallbackLabel || alt} className={className} />;
  }

  return (
    <span
      data-asset-kind="verified-brand-asset"
      className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-white dark:bg-slate-100 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs ${
        unframedCircle ? 'rounded-full' : 'rounded-lg'
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain select-none"
      />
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

export function UpiAppLogo({ appId, className = '' }) {
  const meta = UPI_APP_ASSETS[appId];
  if (!meta) {
    return <NeutralFallbackBadge label={String(appId || 'PAY').slice(0, 6)} className={className} />;
  }
  return (
    <ProviderAssetImage
      src={meta.src}
      alt={`${meta.alt} logo`}
      fallbackLabel={meta.alt}
      unframedCircle={Boolean(meta.unframedCircle)}
      className={className || meta.boxClass}
    />
  );
}

export function WalletBrandLogo({ walletId, className = '' }) {
  return <UpiAppLogo appId={walletId} className={className} />;
}

export function CardNetworkLogo({ networkId, className = '' }) {
  const meta = CARD_NETWORK_ASSETS[networkId];
  if (!meta) return null;
  return (
    <ProviderAssetImage
      src={meta.src}
      alt={`${meta.alt} card network logo`}
      fallbackLabel={meta.alt}
      className={className || meta.boxClass}
    />
  );
}

export function BankBrandLogo({ bankCode, bankName, className = '' }) {
  const meta = BANK_ASSETS[bankCode];
  if (!meta) {
    return <NeutralFallbackBadge label={bankCode || bankName || 'BANK'} className={className || 'h-7 px-2'} />;
  }
  return (
    <ProviderAssetImage
      src={meta.src}
      alt={`${meta.alt} logo`}
      fallbackLabel={bankCode}
      className={className || 'h-7 w-16 px-1.5 py-1'}
    />
  );
}

export function PayLaterBrandLogo({ provider, className = '' }) {
  if (provider?.assetKey && UPI_APP_ASSETS[provider.assetKey]) {
    return <UpiAppLogo appId={provider.assetKey} className={className || 'h-8 w-14 px-2 py-1'} />;
  }
  if (provider?.bankKey && BANK_ASSETS[provider.bankKey]) {
    return <BankBrandLogo bankCode={provider.bankKey} className={className || 'h-8 w-14 px-1.5 py-1'} />;
  }
  return (
    <NeutralFallbackBadge
      label={provider?.badgeText || provider?.id || 'BNPL'}
      className={className || 'h-8 min-w-[3.5rem] px-2.5 text-[11px]'}
    />
  );
}
