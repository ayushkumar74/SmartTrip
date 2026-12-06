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
  Lock,
  QrCode,
  Check,
  Search,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import Button from '../ui/Button';
import { BrandSymbol } from '../ui/BrandLogo';
import { useSettings } from '../../context/SettingsContext';
import {
  PAYMENT_INSTRUMENTS_CONFIG,
  detectCardNetwork,
  passesLuhnCheck,
} from '../../services/paymentAdapter';
import {
  UpiMarkSvg,
  UpiAppLogo,
  CardNetworkLogo,
  BankBrandLogo,
} from './ProviderLogos';

function SimulatedUpiQrBox() {
  return (
    <div className="w-28 h-28 rounded-xl bg-white border border-slate-200 p-2 flex flex-col items-center justify-between shrink-0 shadow-xs relative overflow-hidden">
      <div className="w-full flex items-center justify-between px-0.5">
        <UpiMarkSvg className="w-4 h-4" />
        <span className="text-[7px] font-black tracking-wider uppercase text-slate-500">
          SANDBOX
        </span>
      </div>
      <div className="w-14 h-14 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center gap-0.5">
        <QrCode className="w-6 h-6 text-slate-500" strokeWidth={1.75} />
        <span className="text-[7px] font-bold uppercase tracking-tight text-slate-500">
          Simulated
        </span>
      </div>
      <span className="text-[7px] font-bold text-slate-400 tracking-tight">
        Do not scan live
      </span>
    </div>
  );
}

export default function DemoCheckoutModal(props) {
  if (!props.isOpen) return null;
  return <DemoCheckoutModalInner {...props} />;
}

/**
 * Razorpay-Inspired Checkout Modal
 * Explicit Payment State Machine:
 *   SELECT_METHOD -> PAYMENT_PENDING -> PROCESSING -> SUCCESS | FAILURE
 * Backend order verification stays authoritative via onConfirmPayment.
 */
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
  const [step, setStep] = useState('SELECT_METHOD'); // SELECT_METHOD | PAYMENT_PENDING | PROCESSING | SUCCESS | FAILURE
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [pendingStatusText, setPendingStatusText] = useState('Preparing secure authorization...');
  const [processingMessage, setProcessingMessage] = useState('Verifying payment with SmartTrip backend...');
  const [completedMeta, setCompletedMeta] = useState(null);

  const supportedUpiApps = useMemo(
    () => PAYMENT_INSTRUMENTS_CONFIG.upiApps.filter((a) => a.supported),
    []
  );
  const supportedBanks = useMemo(
    () => PAYMENT_INSTRUMENTS_CONFIG.banks.filter((b) => b.supported),
    []
  );
  const supportedWallets = useMemo(
    () => PAYMENT_INSTRUMENTS_CONFIG.wallets.filter((w) => w.supported),
    []
  );

  // UPI state
  const [upiApp, setUpiApp] = useState(supportedUpiApps[0]?.id || 'Google Pay');
  const [upiId, setUpiId] = useState(supportedUpiApps[0]?.defaultVpa || 'traveler@okaxis');

  // Card state (strictly ephemeral in UI memory; wiped immediately before backend submission)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  // Net Banking state
  const [selectedBankCode, setSelectedBankCode] = useState(supportedBanks[0]?.code || 'HDFC');
  const [bankFilter, setBankFilter] = useState('');

  // Wallet state
  const [selectedWallet, setSelectedWallet] = useState(supportedWallets[0]?.id || 'Amazon Pay');

  const isBusyRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && step !== 'PAYMENT_PENDING' && step !== 'PROCESSING' && step !== 'SUCCESS') {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, step, onCancel]);

  const popularBanks = useMemo(
    () => supportedBanks.filter((b) => b.popular),
    [supportedBanks]
  );

  const filteredBanks = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    if (!q) return supportedBanks;
    return supportedBanks.filter(
      (b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q)
    );
  }, [bankFilter, supportedBanks]);

  if (!isOpen) return null;

  const paymentMethods = [
    { id: 'UPI', label: t('checkout.method.upi'), subtitle: 'GPay, PhonePe, Paytm, BHIM', badge: 'Fastest', icon: Smartphone },
    { id: 'CARD', label: t('checkout.method.card'), subtitle: 'Visa, Mastercard, RuPay', badge: null, icon: CreditCard },
    { id: 'NETBANKING', label: t('checkout.method.netbanking'), subtitle: 'Supported Indian Banks', badge: null, icon: Landmark },
    { id: 'WALLET', label: t('checkout.method.wallet'), subtitle: 'Amazon Pay, Paytm & more', badge: null, icon: Wallet },
  ];

  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedNetwork = detectCardNetwork(cardDigits);
  const selectedBankObj = supportedBanks.find((b) => b.code === selectedBankCode) || supportedBanks[0];

  const formatCardInput = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
  };

  const formatExpiryInput = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const fillSampleCard = () => {
    setCardNumber('4242 0000 0000 4242');
    setCardExpiry('12/28');
    setCardCvv('123');
    setCardHolder('Aarav Sharma');
    setFieldErrors({});
    setErrorMessage('');
  };

  const validateSelectedMethod = () => {
    const errs = {};
    if (activeMethod === 'UPI') {
      const cleanUpi = upiId.trim();
      if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(cleanUpi)) {
        errs.upiId = 'Enter a valid UPI ID (e.g. traveler@okaxis).';
        return { message: errs.upiId, errs };
      }
      return { message: null, errs };
    }
    if (activeMethod === 'CARD') {
      if (!/^\d{13,16}$/.test(cardDigits) || !passesLuhnCheck(cardDigits)) {
        errs.cardNumber = 'Enter a valid 16-digit card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        errs.cardExpiry = 'Use valid MM/YY format.';
      } else {
        const [mmStr, yyStr] = cardExpiry.trim().split('/');
        const expYear = 2000 + Number(yyStr);
        const expMonth = Number(mmStr);
        const now = new Date();
        if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
          errs.cardExpiry = 'Card expiry date is in the past.';
        }
      }
      const expectedCvvLen = detectedNetwork?.id === 'AMEX' ? /^\d{4}$/ : /^\d{3,4}$/;
      if (!expectedCvvLen.test(cardCvv.trim())) {
        errs.cardCvv = detectedNetwork?.id === 'AMEX' ? 'Enter 4-digit CVV.' : 'Enter 3 or 4 digits.';
      }
      if (cardHolder.trim().length < 2) {
        errs.cardHolder = 'Enter the cardholder name.';
      }
      const firstMsg = Object.values(errs)[0] || null;
      return { message: firstMsg, errs };
    }
    if (activeMethod === 'NETBANKING' && !selectedBankObj) {
      return { message: 'Select a supported bank to continue.', errs };
    }
    if (activeMethod === 'WALLET' && !selectedWallet) {
      return { message: 'Select an active wallet to continue.', errs };
    }
    return { message: null, errs };
  };

  const buildMethodSummary = () => {
    if (activeMethod === 'UPI') {
      return {
        method: 'UPI',
        label: `${upiApp} (${upiId.trim()})`,
        pendingText: `Awaiting simulated UPI authorization on ${upiApp} (${upiId.trim()})...`,
      };
    }
    if (activeMethod === 'CARD') {
      const last4 = cardDigits.slice(-4) || '4242';
      return {
        method: 'CARD',
        label: `${detectedNetwork?.name || 'Card'} •••• ${last4}`,
        pendingText: `Connecting to ${detectedNetwork?.name || 'Card'} 3D Secure authorization...`,
      };
    }
    if (activeMethod === 'NETBANKING') {
      return {
        method: 'NETBANKING',
        label: selectedBankObj?.name || selectedBankCode,
        pendingText: `Simulating ${selectedBankObj?.name || 'Bank'} Net Banking authorization...`,
      };
    }
    return {
      method: 'WALLET',
      label: selectedWallet,
      pendingText: `Authorizing ${selectedWallet} payment request...`,
    };
  };

  const handlePayNow = async () => {
    if (isBusyRef.current) return;
    const { message, errs } = validateSelectedMethod();
    setFieldErrors(errs);
    if (message) {
      setErrorMessage(message);
      return;
    }

    isBusyRef.current = true;
    setErrorMessage('');
    const meta = buildMethodSummary();

    // Immediately scrub sensitive card fields from React state prior to gateway call
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setCardHolder('');

    // State 2: PAYMENT_PENDING
    setStep('PAYMENT_PENDING');
    setPendingStatusText(meta.pendingText);

    try {
      await new Promise((resolve) => {
        const tId = setTimeout(resolve, 480);
        timersRef.current.push(tId);
      });

      // State 3: PROCESSING (backend authoritative verification)
      setStep('PROCESSING');
      setProcessingMessage('Confirming payment authorization with SmartTrip backend...');

      const confirmationResult = await onConfirmPayment({
        method: meta.method,
        instrumentLabel: meta.label,
      });

      setCompletedMeta({
        method: meta.method,
        label: meta.label,
        bookingReference: confirmationResult?.bookingReference || null,
        bookingId: confirmationResult?.bookingId || null,
        transactionId: confirmationResult?.transactionId || null,
        paymentStatus: confirmationResult?.paymentStatus || 'COMPLETED',
      });

      // State 4: SUCCESS
      setStep('SUCCESS');

      const completeTimer = setTimeout(() => {
        onComplete?.(confirmationResult);
      }, 650);
      timersRef.current.push(completeTimer);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Payment could not be completed. No charge was made.'
      );
      setStep('FAILURE');
      isBusyRef.current = false;
    }
  };

  const handleSimulateFailure = async () => {
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setErrorMessage('');
    setStep('PAYMENT_PENDING');
    setPendingStatusText('Connecting to bank authorization endpoint...');
    await new Promise((resolve) => {
      const tId = setTimeout(resolve, 300);
      timersRef.current.push(tId);
    });
    setStep('PROCESSING');
    setProcessingMessage('Verifying transaction response...');
    await new Promise((resolve) => {
      const tId = setTimeout(resolve, 350);
      timersRef.current.push(tId);
    });
    setErrorMessage('Payment authorization declined by bank. No amount was charged.');
    setStep('FAILURE');
    isBusyRef.current = false;
  };

  const handleRetry = () => {
    if (isBusyRef.current) return;
    setErrorMessage('');
    setFieldErrors({});
    setStep('SELECT_METHOD');
  };

  const handleClose = () => {
    if (step === 'PAYMENT_PENDING' || step === 'PROCESSING' || step === 'SUCCESS') return;
    onCancel?.();
  };

  const formattedTotal = formatMoney(amount, currency);

  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smarttrip-demo-checkout-title"
    >
      <div className="w-full max-w-[850px] rounded-2xl bg-surface text-primary border border-theme-border shadow-[0_28px_90px_rgba(2,6,23,0.55)] overflow-hidden my-auto">

        {/* Commercial Razorpay-Inspired Merchant Header */}
        <div className="bg-gradient-to-r from-[#091938] via-[#132f6c] to-[#1d4ed8] text-white px-5 py-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
              <BrandSymbol className="w-8 h-8" isWhite />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 id="smarttrip-demo-checkout-title" className="font-black text-base sm:text-lg tracking-tight leading-none">
                  {t('checkout.merchantTitle')}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                  <ShieldCheck className="w-3 h-3" /> Verified
                </span>
              </div>
              <p className="text-xs text-sky-100/85 truncate mt-1">
                {bookingType} · {summaryTitle}{summarySubtitle ? ` · ${summarySubtitle}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 shrink-0">
            <div className="text-right hidden sm:block bg-white/10 border border-white/15 rounded-xl px-3.5 py-1.5">
              <span className="text-[10px] uppercase tracking-wider font-bold text-sky-200/85 block">
                {t('checkout.totalPayable')}
              </span>
              <span className="text-lg font-black text-white leading-tight">{formattedTotal}</span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={step === 'PAYMENT_PENDING' || step === 'PROCESSING' || step === 'SUCCESS'}
              aria-label={t('common.close')}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 disabled:opacity-30 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Security Strip */}
        <div className="px-5 py-2.5 sm:px-6 bg-elevated border-b border-theme-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{t('checkout.trustedBadge')}</span>
          </div>
          <div className="sm:hidden font-black text-accent">
            {t('checkout.totalPayable')}: {formattedTotal}
          </div>
          <div className="hidden sm:flex items-center gap-2 text-[11px] font-medium text-muted">
            <span>UPI · Cards · Net Banking · Wallets</span>
          </div>
        </div>

        {/* State: PAYMENT_PENDING */}
        {step === 'PAYMENT_PENDING' && (
          <div className="p-10 sm:p-16 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center border border-amber-200 dark:border-amber-800/60">
              <RefreshCw className="w-7 h-7 text-amber-600 dark:text-amber-400 animate-spin" />
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
              Payment Pending
            </span>
            <h3 className="text-lg font-black text-primary">Awaiting Authorization</h3>
            <p className="text-sm text-secondary max-w-sm mx-auto">{pendingStatusText}</p>
            <p className="text-xs font-bold text-primary">Payable: {formattedTotal}</p>
          </div>
        )}

        {/* State: PROCESSING */}
        {step === 'PROCESSING' && (
          <div className="p-10 sm:p-16 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center border border-brand-200 dark:border-brand-800">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
            </div>
            <h3 className="text-lg font-black text-primary">{t('checkout.processingTitle')}</h3>
            <p className="text-sm text-secondary max-w-sm mx-auto">{processingMessage}</p>
            <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">
              {t('checkout.processingNote')}
            </p>
          </div>
        )}

        {/* State: SUCCESS */}
        {step === 'SUCCESS' && (
          <div className="p-8 sm:p-14 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center border border-emerald-200 dark:border-emerald-800 animate-fade-in">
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
              <div className="mt-3 inline-flex flex-col gap-1 px-4 py-2.5 rounded-xl bg-elevated border border-theme-border text-xs">
                {completedMeta?.bookingReference && (
                  <span className="font-mono font-bold text-accent">
                    Booking Ref: {completedMeta.bookingReference}
                  </span>
                )}
                {completedMeta?.transactionId && (
                  <span className="font-mono text-secondary">
                    Transaction Ref: {completedMeta.transactionId}
                  </span>
                )}
              </div>
            </div>
            <div>
              <Button
                type="button"
                onClick={() => onComplete?.(completedMeta)}
                className="mt-2 font-bold"
              >
                {t('checkout.viewVoucher')}
              </Button>
            </div>
          </div>
        )}

        {/* State: FAILURE */}
        {step === 'FAILURE' && (
          <div className="p-8 sm:p-14 text-center space-y-5">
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
              <Button type="button" variant="outline" onClick={() => { setErrorMessage(''); setStep('SELECT_METHOD'); }}>
                Change Payment Method
              </Button>
              <Button type="button" onClick={handleRetry} className="font-bold">
                {t('checkout.retryPayment')}
              </Button>
            </div>
          </div>
        )}

        {/* State: SELECT_METHOD */}
        {step === 'SELECT_METHOD' && (
          <div className="grid grid-cols-1 md:grid-cols-12">

            {/* Left Method Rail */}
            <div className="md:col-span-4 bg-elevated/60 border-b md:border-b-0 md:border-r border-theme-border p-3.5 sm:p-4 flex flex-col justify-between gap-4">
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
                          setFieldErrors({});
                        }}
                        className={`relative w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center gap-2.5 cursor-pointer ${
                          active
                            ? 'bg-surface border-brand-500 text-accent shadow-sm ring-1 ring-brand-500/30'
                            : 'bg-transparent border-transparent hover:bg-surface/80 text-secondary hover:text-primary'
                        }`}
                      >
                        {active && (
                          <span className="hidden md:block absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-600 dark:bg-brand-400" />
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
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs sm:text-sm font-bold leading-tight truncate">{pm.label}</span>
                            {pm.badge && (
                              <span className="hidden lg:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                                {pm.badge}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted truncate hidden sm:block mt-0.5">{pm.subtitle}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary Card */}
              <div className="hidden md:block p-3.5 rounded-xl bg-surface border border-theme-border text-xs space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                  Order Summary
                </span>
                <div className="font-bold text-primary leading-snug">{summaryTitle}</div>
                {summarySubtitle && (
                  <div className="text-[11px] text-secondary truncate">{summarySubtitle}</div>
                )}
                <div className="pt-2 border-t border-theme-border flex items-center justify-between">
                  <span className="text-[11px] text-muted">Amount Payable</span>
                  <span className="text-sm font-black text-accent">{formattedTotal}</span>
                </div>
              </div>
            </div>

            {/* Right Payment Form Panel */}
            <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-5 bg-surface">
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

                {/* UPI / QR */}
                {activeMethod === 'UPI' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-page border border-theme-border flex flex-col sm:flex-row items-center sm:items-start gap-4">
                      <SimulatedUpiQrBox />
                      <div className="min-w-0 text-center sm:text-left">
                        <div className="inline-flex items-center gap-1.5 text-xs font-black text-primary">
                          <UpiMarkSvg className="w-4 h-4" />
                          <span>{t('checkout.upi.scanQr')}</span>
                        </div>
                        <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                          Simulated UPI QR interface. Choose an app below or enter a VPA to authorize a test booking without real bank transfer.
                        </p>
                        <ol className="mt-2 space-y-0.5 text-[11px] text-muted list-decimal list-inside text-left inline-block sm:block">
                          <li>Select Google Pay, PhonePe, Paytm, or BHIM</li>
                          <li>Verify VPA format and click Pay {formattedTotal}</li>
                        </ol>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-bold text-primary text-xs uppercase tracking-wider mb-2">
                        {t('checkout.upi.chooseApp')}
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {supportedUpiApps.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              setUpiApp(app.id);
                              setUpiId(app.defaultVpa);
                              setErrorMessage('');
                              setFieldErrors({});
                            }}
                            className={`px-2.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                              upiApp === app.id
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent shadow-xs ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-secondary hover:border-strong hover:text-primary'
                            }`}
                          >
                            <UpiAppLogo appId={app.id} className="w-6 h-6 shrink-0" />
                            <span className="truncate">{app.id}</span>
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
                          setFieldErrors({});
                          setErrorMessage('');
                        }}
                        placeholder="traveler@okaxis"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                          fieldErrors.upiId
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                            : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span>{t('checkout.upi.quickIds')}</span>
                        {['traveler@okaxis', 'user@ybl', 'pay@paytm', 'smarttrip@upi'].map((sample) => (
                          <button
                            key={sample}
                            type="button"
                            onClick={() => {
                              setUpiId(sample);
                              setFieldErrors({});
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

                {/* Credit & Debit Cards */}
                {activeMethod === 'CARD' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 bg-elevated/80 border border-theme-border px-3 py-2 rounded-xl text-[11px] text-secondary font-medium">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
                        <span>Supports Visa, Mastercard, RuPay &amp; Amex (test data only).</span>
                      </span>
                      <button
                        type="button"
                        onClick={fillSampleCard}
                        className="font-bold text-accent hover:underline shrink-0 cursor-pointer"
                      >
                        {t('checkout.card.fillTest')}
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="demoCardNumber" className="text-xs font-bold text-secondary">
                          {t('checkout.card.number')}
                        </label>
                        <div className="flex items-center gap-1.5">
                          {detectedNetwork && detectedNetwork.id !== 'CARD' ? (
                            <CardNetworkLogo networkId={detectedNetwork.id} className="h-5 w-9" />
                          ) : (
                            <div className="flex items-center gap-1 opacity-75">
                              <CardNetworkLogo networkId="VISA" className="h-4 w-7" />
                              <CardNetworkLogo networkId="MASTERCARD" className="h-4 w-7" />
                              <CardNetworkLogo networkId="RUPAY" className="h-4 w-7" />
                            </div>
                          )}
                        </div>
                      </div>
                      <input
                        id="demoCardNumber"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={cardNumber}
                        onChange={(e) => {
                          setCardNumber(formatCardInput(e.target.value));
                          setFieldErrors((prev) => ({ ...prev, cardNumber: '' }));
                          setErrorMessage('');
                        }}
                        placeholder="4242 0000 0000 4242"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                          fieldErrors.cardNumber
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                            : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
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
                            setFieldErrors((prev) => ({ ...prev, cardExpiry: '' }));
                            setErrorMessage('');
                          }}
                          placeholder="MM/YY"
                          className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                            fieldErrors.cardExpiry
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                          }`}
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
                            setFieldErrors((prev) => ({ ...prev, cardCvv: '' }));
                            setErrorMessage('');
                          }}
                          placeholder="•••"
                          className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                            fieldErrors.cardCvv
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                          }`}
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
                          setFieldErrors((prev) => ({ ...prev, cardHolder: '' }));
                          setErrorMessage('');
                        }}
                        placeholder="Name printed on card"
                        className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                          fieldErrors.cardHolder
                            ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                            : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
                      />
                    </div>
                  </div>
                )}

                {/* Net Banking */}
                {activeMethod === 'NETBANKING' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-primary text-sm">{t('checkout.netbanking.heading')}</h4>
                      <span className="text-[11px] font-medium text-muted">
                        {supportedBanks.length} configured banks
                      </span>
                    </div>

                    {!bankFilter.trim() && (
                      <div className="grid grid-cols-4 gap-2">
                        {popularBanks.map((bank) => {
                          const selected = selectedBankCode === bank.code;
                          return (
                            <button
                              key={`pop_${bank.code}`}
                              type="button"
                              onClick={() => {
                                setSelectedBankCode(bank.code);
                                setErrorMessage('');
                              }}
                              className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer ${
                                selected
                                  ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/25'
                                  : 'border-theme-border bg-surface text-primary hover:border-strong'
                              }`}
                            >
                              <BankBrandLogo bankCode={bank.code} className="w-7 h-7" />
                              <span className="text-[10px] font-bold truncate w-full">{bank.code}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={bankFilter}
                        onChange={(e) => setBankFilter(e.target.value)}
                        placeholder="Search Indian bank by name or code..."
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-theme-border bg-input text-xs text-primary placeholder:text-muted focus:outline-none focus:border-brand-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[175px] overflow-y-auto pr-1">
                      {filteredBanks.map((bank) => {
                        const selected = selectedBankCode === bank.code;
                        return (
                          <button
                            key={bank.code}
                            type="button"
                            onClick={() => {
                              setSelectedBankCode(bank.code);
                              setErrorMessage('');
                            }}
                            className={`px-3 py-2.5 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BankBrandLogo bankCode={bank.code} className="w-7 h-7 shrink-0" />
                              <span className="truncate">{bank.name}</span>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                      {filteredBanks.length === 0 && (
                        <div className="col-span-full py-6 text-center text-xs text-muted">
                          No matching bank found in the active configuration.
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-muted">
                      Available banks reflect merchant gateway configuration; sandbox selection simulates bank authorization.
                    </p>
                  </div>
                )}

                {/* Wallets */}
                {activeMethod === 'WALLET' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-primary text-sm">{t('checkout.wallet.heading')}</h4>
                      <span className="text-[11px] font-medium text-muted">
                        {supportedWallets.length} supported wallets
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {supportedWallets.map((w) => {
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
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <UpiAppLogo appId={w.id} className="w-8 h-8 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{w.id}</div>
                              <div className="text-[11px] text-muted truncate">{w.description}</div>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions & Single Honest Test Disclosure */}
              <div className="pt-4 border-t border-theme-border space-y-3">
                <Button
                  type="button"
                  fullWidth
                  size="lg"
                  onClick={handlePayNow}
                  className="font-bold text-base shadow-sm flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4 opacity-80" />
                  <span>{t('checkout.payNow', { amount: formattedTotal })}</span>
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
