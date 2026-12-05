import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  ShieldCheck,
  ArrowLeft,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Sparkles,
  Lock,
  QrCode,
  Check,
  Search,
} from 'lucide-react';
import Button from '../ui/Button';
import { BrandSymbol } from '../ui/BrandLogo';
import { useSettings } from '../../context/SettingsContext';

const UPI_APPS = [
  { id: 'Google Pay', short: 'GPay', defaultVpa: 'demo@okaxis', accent: 'text-blue-600 dark:text-blue-400' },
  { id: 'PhonePe', short: 'PhonePe', defaultVpa: 'traveler@ybl', accent: 'text-purple-600 dark:text-purple-400' },
  { id: 'Paytm', short: 'Paytm', defaultVpa: 'test@paytm', accent: 'text-sky-600 dark:text-sky-400' },
];

const POPULAR_BANKS = [
  { name: 'HDFC Bank', code: 'HDFC', tint: 'bg-blue-600' },
  { name: 'ICICI Bank', code: 'ICICI', tint: 'bg-orange-600' },
  { name: 'State Bank of India', code: 'SBI', tint: 'bg-sky-600' },
  { name: 'Axis Bank', code: 'AXIS', tint: 'bg-rose-700' },
  { name: 'Kotak Mahindra Bank', code: 'KOTAK', tint: 'bg-red-600' },
  { name: 'Punjab National Bank', code: 'PNB', tint: 'bg-amber-700' },
  { name: 'Yes Bank', code: 'YES', tint: 'bg-indigo-600' },
  { name: 'IndusInd Bank', code: 'INDUS', tint: 'bg-emerald-700' },
];

const DEMO_WALLETS = [
  { id: 'Amazon Pay', desc: 'Simulated Wallet Balance', badge: 'APay', tint: 'bg-amber-500' },
  { id: 'Paytm Wallet', desc: 'Demo Instant Pay', badge: 'Paytm', tint: 'bg-sky-600' },
  { id: 'PhonePe Wallet', desc: 'Test Wallet Account', badge: 'Pe', tint: 'bg-purple-600' },
  { id: 'Mobikwik', desc: 'Demo Quick Checkout', badge: 'MK', tint: 'bg-blue-700' },
];

function detectCardNetwork(digits) {
  if (!digits) return null;
  if (digits.startsWith('4')) return { name: 'VISA', badgeClass: 'bg-blue-600 text-white' };
  if (/^(5[1-5]|2[2-7])/.test(digits)) return { name: 'Mastercard', badgeClass: 'bg-orange-600 text-white' };
  if (/^(60|65|81|82)/.test(digits)) return { name: 'RuPay', badgeClass: 'bg-emerald-600 text-white' };
  return { name: 'Demo Card', badgeClass: 'bg-elevated text-secondary border border-theme-border' };
}

function DemoQrGraphic() {
  // Deterministic decorative finder-pattern SVG matrix representing a simulated QR graphic
  const blocks = [
    [1, 1, 1, 0, 1, 0, 1, 1, 1],
    [1, 0, 1, 0, 0, 1, 1, 0, 1],
    [1, 1, 1, 0, 1, 0, 1, 1, 1],
    [0, 0, 0, 1, 1, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 1, 1, 0, 1],
    [0, 1, 0, 0, 1, 0, 0, 1, 0],
    [1, 1, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 1, 0, 1, 0],
    [1, 1, 1, 0, 1, 0, 1, 1, 1],
  ];

  return (
    <svg viewBox="0 0 90 90" className="w-20 h-20 rounded-lg bg-white p-1.5 border border-slate-200 shrink-0" aria-hidden="true">
      {blocks.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}_${c}`}
              x={c * 10 + 1}
              y={r * 10 + 1}
              width="8"
              height="8"
              rx="1.5"
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

export default function DemoCheckoutModal(props) {
  if (!props.isOpen) return null;
  return <DemoCheckoutModalInner {...props} />;
}

function DemoCheckoutModalInner({
  isOpen,
  amount,
  currency = 'INR',
  bookingType = 'FLIGHT',
  summaryTitle = 'SmartTrip Reservation',
  summarySubtitle = '',
  onConfirmPayment,
  onComplete,
  onCancel,
}) {
  const { formatMoney, t } = useSettings();
  const [activeMethod, setActiveMethod] = useState('UPI');
  const [step, setStep] = useState('form'); // 'form' | 'processing' | 'success' | 'failed'
  const [errorMessage, setErrorMessage] = useState('');
  const [processingMessage, setProcessingMessage] = useState('Authorizing simulated payment...');
  const [completedMeta, setCompletedMeta] = useState(null);

  // UPI state
  const [upiApp, setUpiApp] = useState('Google Pay');
  const [upiId, setUpiId] = useState('demo@okaxis');

  // Card state (strictly local demo state; cleared before callbacks & never transmitted)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  // Net Banking state
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [bankFilter, setBankFilter] = useState('');

  // Wallet state
  const [selectedWallet, setSelectedWallet] = useState('Amazon Pay');

  const isBusyRef = useRef(false);
  const autoCompleteTimerRef = useRef(null);

  useEffect(() => () => {
    if (autoCompleteTimerRef.current) clearTimeout(autoCompleteTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && step !== 'processing' && step !== 'success') {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, step, onCancel]);

  useEffect(() => () => {
    if (autoCompleteTimerRef.current) clearTimeout(autoCompleteTimerRef.current);
  }, []);

  const filteredBanks = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    if (!q) return POPULAR_BANKS;
    return POPULAR_BANKS.filter(
      (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [bankFilter]);

  if (!isOpen) return null;

  const paymentMethods = [
    { id: 'UPI', label: t('checkout.method.upi'), subtitle: t('checkout.method.upiSub'), icon: Smartphone },
    { id: 'CARD', label: t('checkout.method.card'), subtitle: t('checkout.method.cardSub'), icon: CreditCard },
    { id: 'NETBANKING', label: t('checkout.method.netbanking'), subtitle: t('checkout.method.netbankingSub'), icon: Landmark },
    { id: 'WALLET', label: t('checkout.method.wallet'), subtitle: t('checkout.method.walletSub'), icon: Wallet },
  ];

  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedNetwork = detectCardNetwork(cardDigits);

  const formatCardInput = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
  };

  const formatExpiryInput = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const fillDemoCard = () => {
    setCardNumber('4242 0000 0000 4242');
    setCardExpiry('12/28');
    setCardCvv('123');
    setCardHolder('Demo Traveler');
    setErrorMessage('');
  };

  const validateSelectedMethod = () => {
    if (activeMethod === 'UPI') {
      const cleanUpi = upiId.trim();
      if (!/^[\w.-]{2,}@[\w.-]{2,}$/.test(cleanUpi)) {
        return 'Enter a valid demo UPI ID (for example: demo@okaxis).';
      }
      return null;
    }
    if (activeMethod === 'CARD') {
      if (!/^\d{12,16}$/.test(cardDigits)) {
        return 'Enter a 16-digit test card number or click "Fill Test Card".';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        return 'Enter test expiry in MM/YY format.';
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        return 'Enter a 3-digit demo CVV (e.g., 123).';
      }
      if (cardHolder.trim().length < 2) {
        return 'Enter a demo cardholder name.';
      }
      return null;
    }
    if (activeMethod === 'NETBANKING') {
      if (!selectedBank) return 'Select a demo bank to continue.';
      return null;
    }
    if (activeMethod === 'WALLET') {
      if (!selectedWallet) return 'Select a demo wallet to continue.';
      return null;
    }
    return null;
  };

  const buildMethodSummary = () => {
    if (activeMethod === 'UPI') return { method: 'UPI', label: `${upiApp} (${upiId.trim()})` };
    if (activeMethod === 'CARD') {
      const last4 = cardDigits.slice(-4) || '4242';
      return { method: 'CARD', label: `${detectedNetwork?.name || 'Demo Card'} •••• ${last4}` };
    }
    if (activeMethod === 'NETBANKING') return { method: 'NETBANKING', label: selectedBank };
    return { method: 'WALLET', label: selectedWallet };
  };

  const handlePayNow = async () => {
    if (isBusyRef.current) return;
    const validationErr = validateSelectedMethod();
    if (validationErr) {
      setErrorMessage(validationErr);
      return;
    }

    isBusyRef.current = true;
    setErrorMessage('');
    setStep('processing');
    setProcessingMessage('Authorizing simulated demo payment...');

    const meta = buildMethodSummary();

    try {
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardHolder('');

      await new Promise((resolve) => setTimeout(resolve, 650));
      setProcessingMessage('Payment approved. Confirming your SmartTrip booking...');

      const confirmationResult = await onConfirmPayment({
        method: meta.method,
        instrumentLabel: meta.label,
      });

      setCompletedMeta({
        method: meta.method,
        label: meta.label,
        bookingReference: confirmationResult?.bookingReference || null,
        bookingId: confirmationResult?.bookingId || null,
      });
      setStep('success');

      autoCompleteTimerRef.current = setTimeout(() => {
        onComplete?.(confirmationResult);
      }, 650);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Simulated payment could not be completed. No booking was created.'
      );
      setStep('failed');
      isBusyRef.current = false;
    }
  };

  const handleSimulateFailure = async () => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setErrorMessage('');
    setStep('processing');
    setProcessingMessage('Simulating declined demo authorization...');
    await new Promise((resolve) => setTimeout(resolve, 500));
    setErrorMessage('Simulated demo payment failed as requested. No booking was created and no money was charged.');
    setStep('failed');
    isBusyRef.current = false;
  };

  const handleRetry = () => {
    if (isBusyRef.current) return;
    setErrorMessage('');
    setStep('form');
  };

  const handleClose = () => {
    if (step === 'processing' || step === 'success') return;
    onCancel?.();
  };

  const formattedTotal = formatMoney(amount, currency);

  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smarttrip-demo-checkout-title"
    >
      <div className="w-full max-w-[760px] rounded-2xl bg-surface text-primary border border-theme-border shadow-[0_24px_80px_rgba(2,6,23,0.45)] overflow-hidden my-auto">

        {/* Top Razorpay-Inspired Merchant Header */}
        <div className="bg-gradient-to-r from-[#0f2557] via-[#17367d] to-[#1d4ed8] text-white px-5 py-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-inner">
              <BrandSymbol className="w-7 h-7" isWhite />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="smarttrip-demo-checkout-title" className="font-black text-base tracking-tight leading-none">
                  {t('checkout.merchantTitle')}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400/20 text-amber-200 border border-amber-300/35">
                  <Sparkles className="w-2.5 h-2.5" /> {t('checkout.testBadge')}
                </span>
              </div>
              <p className="text-xs text-sky-100/85 truncate mt-1">
                {bookingType} · {summaryTitle}{summarySubtitle ? ` · ${summarySubtitle}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <span className="text-[10px] uppercase tracking-wider font-bold text-sky-200/80 block">
                {t('checkout.totalPayable')}
              </span>
              <span className="text-lg font-black text-white leading-none">{formattedTotal}</span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={step === 'processing' || step === 'success'}
              aria-label={t('common.close')}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 disabled:opacity-30 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-header Trust & Test Disclosure Strip */}
        <div className="px-5 py-2.5 sm:px-6 bg-elevated border-b border-theme-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{t('checkout.trustedBadge')}</span>
          </div>
          <div className="sm:hidden font-black text-accent">
            {t('checkout.totalPayable')}: {formattedTotal}
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-muted">
            <Lock className="w-3.5 h-3.5" />
            <span>SIMULATED_DEMO · No real charge</span>
          </div>
        </div>

        {/* Body States */}
        {step === 'processing' && (
          <div className="p-10 sm:p-14 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-brand-50 dark:bg-brand-950/50 flex items-center justify-center border border-brand-200 dark:border-brand-800">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
            </div>
            <h3 className="text-lg font-black text-primary">{t('checkout.processingTitle')}</h3>
            <p className="text-sm text-secondary max-w-sm mx-auto">{processingMessage}</p>
            <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">
              {t('checkout.processingNote')}
            </p>
          </div>
        )}

        {step === 'success' && (
          <div className="p-8 sm:p-12 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 mb-2">
                {t('checkout.successBadge')}
              </span>
              <h3 className="text-xl font-black text-primary">{t('checkout.successTitle')}</h3>
              <p className="text-sm text-secondary mt-1">
                {formattedTotal} · <span className="font-semibold text-primary">{completedMeta?.label}</span>
              </p>
              {completedMeta?.bookingReference && (
                <p className="text-xs font-mono font-bold text-accent mt-2">
                  Ref: {completedMeta.bookingReference}
                </p>
              )}
            </div>
            <Button
              type="button"
              onClick={() => onComplete?.(completedMeta)}
              className="mt-2 font-bold"
            >
              {t('checkout.viewVoucher')}
            </Button>
          </div>
        )}

        {step === 'failed' && (
          <div className="p-8 sm:p-12 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center border border-red-200 dark:border-red-800">
              <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/60 mb-2">
                {t('checkout.failedBadge')}
              </span>
              <h3 className="text-xl font-black text-primary">{t('checkout.failedTitle')}</h3>
              <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
                {errorMessage || t('booking.review.cancelledMsg')}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                <ArrowLeft className="w-4 h-4 mr-1.5" /> {t('checkout.backReview')}
              </Button>
              <Button type="button" onClick={handleRetry} className="font-bold">
                {t('checkout.retryPayment')}
              </Button>
            </div>
          </div>
        )}

        {step === 'form' && (
          <div className="grid grid-cols-1 md:grid-cols-12">

            {/* Left Rail: Razorpay-Style Payment Option Tabs */}
            <div className="md:col-span-4 bg-elevated/70 border-b md:border-b-0 md:border-r border-theme-border p-3.5 sm:p-4 flex flex-col justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted mb-2.5 px-1">
                  {t('checkout.paymentMethods')}
                </p>
                <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                  {paymentMethods.map((pm) => {
                    const Icon = pm.icon;
                    const active = activeMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setActiveMethod(pm.id);
                          setErrorMessage('');
                        }}
                        className={`relative w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                          active
                            ? 'bg-surface border-brand-500 text-accent shadow-sm ring-1 ring-brand-500/30'
                            : 'bg-transparent border-transparent hover:bg-surface/80 text-secondary hover:text-primary'
                        }`}
                      >
                        {active && (
                          <span className="hidden md:block absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-600" />
                        )}
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            active
                              ? 'bg-brand-50 dark:bg-brand-950/60 text-accent'
                              : 'bg-surface border border-theme-border text-muted'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold leading-tight truncate">{pm.label}</div>
                          <div className="text-[10px] text-muted truncate hidden sm:block">{pm.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="hidden md:block p-3 rounded-xl bg-surface border border-theme-border text-[11px] text-muted leading-relaxed">
                <span className="font-bold text-primary block mb-0.5">Order Summary</span>
                <span>{summaryTitle}</span>
                <span className="block font-black text-accent mt-1">{formattedTotal}</span>
              </div>
            </div>

            {/* Right Panel: Selected Method Details + Actions */}
            <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                {errorMessage && (
                  <div
                    className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs font-semibold flex items-start gap-2"
                    role="alert"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {activeMethod === 'UPI' && (
                  <div className="space-y-4">
                    {/* Simulated QR Panel */}
                    <div className="p-3.5 rounded-xl bg-page border border-theme-border flex items-center gap-4">
                      <DemoQrGraphic />
                      <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-primary">
                          <QrCode className="w-3.5 h-3.5 text-accent" />
                          <span>{t('checkout.upi.scanQr')}</span>
                        </div>
                        <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                          {t('checkout.upi.scanQrHint')}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 text-[10px] font-bold text-accent">
                          <span>GPay</span>
                          <span>•</span>
                          <span>PhonePe</span>
                          <span>•</span>
                          <span>Paytm</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-bold text-primary text-xs uppercase tracking-wider mb-2">
                        {t('checkout.upi.chooseApp')}
                      </h4>
                      <div className="grid grid-cols-3 gap-2">
                        {UPI_APPS.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              setUpiApp(app.id);
                              setUpiId(app.defaultVpa);
                              setErrorMessage('');
                            }}
                            className={`px-3 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                              upiApp === app.id
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 text-accent shadow-xs'
                                : 'border-theme-border bg-surface text-secondary hover:border-strong hover:text-primary'
                            }`}
                          >
                            <span>{app.id}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demoUpiId" className="block text-xs font-bold text-secondary mb-1.5">
                        {t('checkout.upi.idLabel')}
                      </label>
                      <input
                        id="demoUpiId"
                        type="text"
                        value={upiId}
                        onChange={(e) => {
                          setUpiId(e.target.value);
                          setErrorMessage('');
                        }}
                        placeholder="demo@okaxis"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-theme-border bg-input text-sm font-semibold text-primary placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span>{t('checkout.upi.quickIds')}</span>
                        {['demo@okaxis', 'traveler@ybl', 'test@paytm'].map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => {
                              setUpiId(sample);
                              setErrorMessage('');
                            }}
                            className="px-2 py-0.5 rounded bg-elevated hover:bg-brand-50 dark:hover:bg-brand-950/50 text-secondary hover:text-accent font-mono text-[11px] cursor-pointer border border-theme-border"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeMethod === 'CARD' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-3 py-2 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                      <span>{t('checkout.card.banner')}</span>
                      <button
                        type="button"
                        onClick={fillDemoCard}
                        className="font-bold underline text-accent shrink-0 cursor-pointer"
                      >
                        {t('checkout.card.fillTest')}
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="demoCardNumber" className="text-xs font-bold text-secondary">
                          {t('checkout.card.number')}
                        </label>
                        {detectedNetwork && (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wider ${detectedNetwork.badgeClass}`}>
                            {detectedNetwork.name}
                          </span>
                        )}
                      </div>
                      <input
                        id="demoCardNumber"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(formatCardInput(e.target.value));
                          setErrorMessage('');
                        }}
                        placeholder="4242 0000 0000 4242"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-theme-border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="demoCardExpiry" className="block text-xs font-bold text-secondary mb-1">
                          {t('checkout.card.expiry')}
                        </label>
                        <input
                          id="demoCardExpiry"
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={cardExpiry}
                          onChange={(e) => {
                            setCardExpiry(formatExpiryInput(e.target.value));
                            setErrorMessage('');
                          }}
                          placeholder="12/28"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-theme-border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                      <div>
                        <label htmlFor="demoCardCvv" className="block text-xs font-bold text-secondary mb-1">
                          {t('checkout.card.cvv')}
                        </label>
                        <input
                          id="demoCardCvv"
                          type="password"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => {
                            setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
                            setErrorMessage('');
                          }}
                          placeholder="123"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-theme-border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="demoCardHolder" className="block text-xs font-bold text-secondary mb-1">
                        {t('checkout.card.holder')}
                      </label>
                      <input
                        id="demoCardHolder"
                        type="text"
                        autoComplete="off"
                        value={cardHolder}
                        onChange={(e) => {
                          setCardHolder(e.target.value);
                          setErrorMessage('');
                        }}
                        placeholder="Demo Traveler"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-theme-border bg-input text-sm font-semibold text-primary placeholder:text-muted focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>
                )}

                {activeMethod === 'NETBANKING' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-primary text-sm">{t('checkout.netbanking.heading')}</h4>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bankFilter}
                        onChange={(e) => setBankFilter(e.target.value)}
                        placeholder={t('common.search')}
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-theme-border bg-input text-xs text-primary placeholder:text-muted focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-1">
                      {filteredBanks.map((bank) => {
                        const selected = selectedBank === bank.name;
                        return (
                          <button
                            key={bank.name}
                            type="button"
                            onClick={() => {
                              setSelectedBank(bank.name);
                              setErrorMessage('');
                            }}
                            className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 text-accent'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-6 h-6 rounded-md ${bank.tint} text-white text-[9px] font-black flex items-center justify-center shrink-0`}>
                                {bank.code.slice(0, 3)}
                              </span>
                              <span className="truncate">{bank.name}</span>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-muted">{t('checkout.netbanking.note')}</p>
                  </div>
                )}

                {activeMethod === 'WALLET' && (
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-primary text-sm">{t('checkout.wallet.heading')}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {DEMO_WALLETS.map((w) => {
                        const selected = selectedWallet === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              setSelectedWallet(w.id);
                              setErrorMessage('');
                            }}
                            className={`px-3.5 py-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 text-accent'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <span className={`w-8 h-8 rounded-lg ${w.tint} text-white text-[10px] font-black flex items-center justify-center shrink-0`}>
                              {w.badge}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{w.id}</div>
                              <div className="text-[11px] text-muted truncate">{w.desc}</div>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions & Disclosure */}
              <div className="pt-4 border-t border-theme-border space-y-3">
                <Button
                  type="button"
                  fullWidth
                  size="lg"
                  onClick={handlePayNow}
                  className="font-bold text-base shadow-sm"
                >
                  {t('checkout.payNow', { amount: formattedTotal })}
                </Button>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> {t('checkout.backReview')}
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateFailure}
                    className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    {t('checkout.simulateFailure')}
                  </button>
                </div>

                <p className="text-[10px] text-muted text-center leading-relaxed">
                  {t('checkout.termsDisclosure')}
                </p>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
