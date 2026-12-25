import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  CalendarClock,
  ArrowLeft,
  X,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Lock,
  Check,
  Search,
  Sparkles,
  RefreshCw,
  Clock,
  Ban,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import Button from '../ui/Button';
import BrandLogo from '../ui/BrandLogo';
import AirlineLogo from '../flights/AirlineLogo';
import { useSettings } from '../../context/SettingsContext';
import {
  PAYMENT_INSTRUMENTS_CONFIG,
  detectCardNetwork,
  passesLuhnCheck,
} from '../../services/paymentAdapter';
import {
  UpiMarkSvg,
  UpiAppLogo,
  WalletBrandLogo,
  CardNetworkLogo,
  BankBrandLogo,
  PayLaterBrandLogo,
} from './ProviderLogos';

export const PAYMENT_STATES = {
  METHOD_SELECTED: 'METHOD_SELECTED',
  PAYMENT_INITIATED: 'PAYMENT_INITIATED',
  PAYMENT_PENDING: 'PAYMENT_PENDING',
  PROCESSING: 'PROCESSING',
  PAYMENT_SUCCESS: 'PAYMENT_SUCCESS',
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  PAYMENT_CANCELLED: 'PAYMENT_CANCELLED',
  PAYMENT_TIMEOUT: 'PAYMENT_TIMEOUT',
  PAYMENT_VERIFICATION_REQUIRED: 'PAYMENT_VERIFICATION_REQUIRED',
};

const ACTIVE_LOCKED_STATES = new Set([
  PAYMENT_STATES.PAYMENT_INITIATED,
  PAYMENT_STATES.PAYMENT_PENDING,
  PAYMENT_STATES.PROCESSING,
  PAYMENT_STATES.PAYMENT_SUCCESS,
]);

export default function DemoCheckoutModal(props) {
  if (!props.isOpen) return null;
  return <DemoCheckoutModalInner {...props} />;
}

/**
 * Razorpay-Inspired Checkout Modal
 * Full 9-State Payment Architecture:
 *   METHOD_SELECTED -> PAYMENT_INITIATED -> PAYMENT_PENDING -> PROCESSING ->
 *   PAYMENT_SUCCESS | PAYMENT_FAILED | PAYMENT_CANCELLED | PAYMENT_TIMEOUT | PAYMENT_VERIFICATION_REQUIRED
 */
function DemoCheckoutModalInner({
  isOpen,
  amount,
  currency = 'INR',
  bookingType = 'FLIGHT',
  summaryTitle = 'SmartTrip Reservation',
  summarySubtitle = '',
  airlineMeta = null,
  priceBreakdown = null,
  merchantRef = '',
  onConfirmPayment,
  onReconcilePayment,
  onComplete,
  onCancel,
}) {
  const { formatMoney, t } = useSettings();
  const [activeMethod, setActiveMethod] = useState('UPI');
  const [paymentState, setPaymentState] = useState(PAYMENT_STATES.METHOD_SELECTED);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState('Preparing payment session...');
  const [completedMeta, setCompletedMeta] = useState(null);
  const [lastMethodMeta, setLastMethodMeta] = useState(null);
  const [reconciling, setReconciling] = useState(false);
  const [showSummaryMobile, setShowSummaryMobile] = useState(false);

  const [sessionRef] = useState(
    () => merchantRef || `ST-PAY-${Date.now().toString(36).toUpperCase().slice(-6)}`
  );

  const allUpiApps = useMemo(() => PAYMENT_INSTRUMENTS_CONFIG.upiApps, []);
  const supportedUpiApps = useMemo(() => allUpiApps.filter((a) => a.supported), [allUpiApps]);
  const allBanks = useMemo(() => PAYMENT_INSTRUMENTS_CONFIG.banks, []);
  const supportedBanks = useMemo(() => allBanks.filter((b) => b.supported), [allBanks]);
  const allWallets = useMemo(() => PAYMENT_INSTRUMENTS_CONFIG.wallets, []);
  const allPayLater = useMemo(() => PAYMENT_INSTRUMENTS_CONFIG.payLaterProviders || [], []);

  // UPI state (no fabricated default user VPA!)
  const [upiApp, setUpiApp] = useState(supportedUpiApps[0]?.id || 'Google Pay');
  const [showCollectVpa, setShowCollectVpa] = useState(false);
  const [upiId, setUpiId] = useState('');

  // Card state (ephemeral in memory; cleared before submission)
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');

  // Net Banking state
  const [selectedBankCode, setSelectedBankCode] = useState(supportedBanks[0]?.code || 'HDFC');
  const [bankFilter, setBankFilter] = useState('');

  // Wallet state
  const [selectedWallet, setSelectedWallet] = useState(
    allWallets.find((w) => w.supported)?.id || 'Amazon Pay'
  );

  // Pay Later state (direct mobile simulation — no OTP challenge)
  const [selectedPayLater, setSelectedPayLater] = useState(
    allPayLater.find((p) => p.supported)?.id || 'Simpl'
  );
  const [payLaterMobile, setPayLaterMobile] = useState('');

  const isBusyRef = useRef(false);
  const cancelledByUserRef = useRef(false);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !ACTIVE_LOCKED_STATES.has(paymentState)) {
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, paymentState, onCancel]);

  const popularBanks = useMemo(() => allBanks.filter((b) => b.popular), [allBanks]);

  const filteredBanks = useMemo(() => {
    const q = bankFilter.trim().toLowerCase();
    if (!q) return allBanks;
    return allBanks.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q)
    );
  }, [bankFilter, allBanks]);

  if (!isOpen) return null;

  const paymentMethods = [
    { id: 'UPI', label: t('checkout.method.upi'), subtitle: 'GPay, PhonePe, Paytm, BHIM', badge: 'Preferred', icon: Smartphone },
    { id: 'CARD', label: t('checkout.method.card'), subtitle: 'Visa, Mastercard, RuPay, Amex', badge: null, icon: CreditCard },
    { id: 'NETBANKING', label: t('checkout.method.netbanking'), subtitle: `${supportedBanks.length} Indian Banks`, badge: null, icon: Landmark },
    { id: 'WALLET', label: t('checkout.method.wallet'), subtitle: 'Amazon Pay, PhonePe & more', badge: null, icon: Wallet },
    { id: 'PAYLATER', label: t('checkout.method.paylater'), subtitle: 'Simpl, LazyPay, BNPL', badge: null, icon: CalendarClock },
  ];

  const cardDigits = cardNumber.replace(/\D/g, '');
  const detectedNetwork = detectCardNetwork(cardDigits);
  const selectedBankObj = allBanks.find((b) => b.code === selectedBankCode) || supportedBanks[0];
  const selectedWalletObj = allWallets.find((w) => w.id === selectedWallet) || allWallets[0];
  const selectedPayLaterObj = allPayLater.find((p) => p.id === selectedPayLater) || allPayLater[0];

  const formatCardInput = (raw) => {
    const digits = raw.replace(/\D/g, '').slice(0, 19);
    if (/^3[47]/.test(digits)) {
      const p1 = digits.slice(0, 4);
      const p2 = digits.slice(4, 10);
      const p3 = digits.slice(10, 15);
      return [p1, p2, p3].filter(Boolean).join(' ');
    }
    return digits.slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ').trim();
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
    setCardHolder('Test Traveler');
    setFieldErrors({});
    setErrorMessage('');
  };

  const validateSelectedMethod = () => {
    const errs = {};
    if (activeMethod === 'UPI') {
      const chosenApp = allUpiApps.find((a) => a.id === upiApp);
      if (!chosenApp || !chosenApp.supported) {
        return { message: 'Select a supported UPI application to continue.', errs };
      }
      if (showCollectVpa || upiId.trim().length > 0) {
        const cleanUpi = upiId.trim();
        if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(cleanUpi)) {
          errs.upiId = 'Enter a valid UPI ID (example: name@bankhandle).';
          return { message: errs.upiId, errs };
        }
      }
      return { message: null, errs };
    }
    if (activeMethod === 'CARD') {
      const expectedMin = detectedNetwork?.id === 'AMEX' ? 15 : 13;
      if (cardDigits.length < expectedMin || cardDigits.length > 19 || !passesLuhnCheck(cardDigits)) {
        errs.cardNumber = 'Enter a valid card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        errs.cardExpiry = 'Use MM/YY format.';
      } else {
        const [mmStr, yyStr] = cardExpiry.trim().split('/');
        const expYear = 2000 + Number(yyStr);
        const expMonth = Number(mmStr);
        const now = new Date();
        if (expYear < now.getFullYear() || (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)) {
          errs.cardExpiry = 'Card expiry date is in the past.';
        }
      }
      const isAmex = detectedNetwork?.id === 'AMEX';
      const cvvRegex = isAmex ? /^\d{4}$/ : /^\d{3}$/;
      if (!cvvRegex.test(cardCvv.trim())) {
        errs.cardCvv = isAmex ? 'Enter 4-digit CID/CVV.' : 'Enter 3-digit CVV.';
      }
      if (cardHolder.trim().length < 2) {
        errs.cardHolder = 'Enter the cardholder name.';
      }
      const firstMsg = Object.values(errs)[0] || null;
      return { message: firstMsg, errs };
    }
    if (activeMethod === 'NETBANKING') {
      if (!selectedBankObj || !selectedBankObj.supported) {
        return { message: 'Selected bank is currently unavailable. Choose a supported bank.', errs };
      }
    }
    if (activeMethod === 'WALLET') {
      if (!selectedWalletObj || !selectedWalletObj.supported) {
        return { message: 'Selected wallet is currently unavailable.', errs };
      }
    }
    if (activeMethod === 'PAYLATER') {
      if (!selectedPayLaterObj || !selectedPayLaterObj.supported) {
        return { message: 'Selected Pay Later provider is unavailable.', errs };
      }
      const cleanDigits = payLaterMobile.replace(/\D/g, '');
      if (!/^[6-9]\d{9}$/.test(cleanDigits)) {
        errs.payLaterMobile = 'Enter a valid 10-digit Indian mobile number.';
        return { message: errs.payLaterMobile, errs };
      }
    }
    return { message: null, errs };
  };

  const buildMethodSummary = () => {
    if (activeMethod === 'UPI') {
      const cleanVpa = upiId.trim();
      return {
        method: 'UPI',
        label: cleanVpa ? `${upiApp} (${cleanVpa})` : `${upiApp} · UPI App`,
        pendingText: cleanVpa
          ? `Verifying UPI collect request for ${cleanVpa} via ${upiApp}...`
          : `Processing ${upiApp} payment...`,
      };
    }
    if (activeMethod === 'CARD') {
      const last4 = cardDigits.slice(-4) || '4242';
      return {
        method: 'CARD',
        label: `${detectedNetwork?.name || 'Card'} •••• ${last4}`,
        pendingText: `Processing ${detectedNetwork?.name || 'Card'} payment...`,
      };
    }
    if (activeMethod === 'NETBANKING') {
      return {
        method: 'NETBANKING',
        label: selectedBankObj?.name || selectedBankCode,
        pendingText: `Connecting to ${selectedBankObj?.name || 'Bank'} Net Banking...`,
      };
    }
    if (activeMethod === 'PAYLATER') {
      const cleanDigits = payLaterMobile.replace(/\D/g, '');
      return {
        method: 'PAYLATER',
        label: `${selectedPayLaterObj?.id || selectedPayLater} (+91 ${cleanDigits.slice(0, 2)}••••${cleanDigits.slice(-4)})`,
        pendingText: `Processing ${selectedPayLaterObj?.id || 'Pay Later'} authorization...`,
      };
    }
    return {
      method: 'WALLET',
      label: selectedWalletObj?.id || selectedWallet,
      pendingText: `Processing ${selectedWalletObj?.id || selectedWallet} payment...`,
    };
  };

  const waitMs = (ms) =>
    new Promise((resolve) => {
      const tId = setTimeout(resolve, ms);
      timersRef.current.push(tId);
    });

  const runReconciliationCheck = async () => {
    if (!onReconcilePayment) return null;
    try {
      setReconciling(true);
      const statusResult = await onReconcilePayment();
      if (statusResult?.paymentStatus === 'COMPLETED' || statusResult?.bookingStatus === 'CONFIRMED') {
        setCompletedMeta({
          method: lastMethodMeta?.method || activeMethod,
          label: lastMethodMeta?.label || activeMethod,
          bookingReference: statusResult.bookingReference || null,
          bookingId: statusResult.bookingId || null,
          transactionId: statusResult.transactionId || null,
          paymentStatus: 'COMPLETED',
        });
        setPaymentState(PAYMENT_STATES.PAYMENT_SUCCESS);
        return true;
      }
      setPaymentState(PAYMENT_STATES.PAYMENT_VERIFICATION_REQUIRED);
      return false;
    } catch {
      setPaymentState(PAYMENT_STATES.PAYMENT_VERIFICATION_REQUIRED);
      return false;
    } finally {
      setReconciling(false);
    }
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
    cancelledByUserRef.current = false;
    setErrorMessage('');
    const meta = buildMethodSummary();
    setLastMethodMeta(meta);

    // Wipe ephemeral sensitive card fields from state before initiating gateway flow
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setCardHolder('');

    // State 2: PAYMENT_INITIATED
    setPaymentState(PAYMENT_STATES.PAYMENT_INITIATED);
    setStatusMessage(`Creating payment intent (${sessionRef})...`);
    await waitMs(240);
    if (cancelledByUserRef.current) return;

    // State 3: PAYMENT_PENDING
    setPaymentState(PAYMENT_STATES.PAYMENT_PENDING);
    setStatusMessage(meta.pendingText);
    await waitMs(380);
    if (cancelledByUserRef.current) return;

    // State 4: PROCESSING (authoritative backend confirmation)
    setPaymentState(PAYMENT_STATES.PROCESSING);
    setStatusMessage('Confirming booking & payment status with SmartTrip backend...');

    try {
      const confirmationResult = await Promise.race([
        onConfirmPayment({
          method: meta.method,
          instrumentLabel: meta.label,
          sessionRef,
        }),
        new Promise((_, reject) => {
          const timeoutId = setTimeout(() => {
            const timeoutErr = new Error('Gateway response timed out before confirmation was received.');
            timeoutErr.isTimeout = true;
            reject(timeoutErr);
          }, 25000);
          timersRef.current.push(timeoutId);
        }),
      ]);

      const resolvedMeta = {
        method: meta.method,
        label: meta.label,
        bookingReference: confirmationResult?.bookingReference || null,
        bookingId: confirmationResult?.bookingId || null,
        transactionId: confirmationResult?.transactionId || null,
        paymentStatus: confirmationResult?.paymentStatus || 'COMPLETED',
      };
      setCompletedMeta(resolvedMeta);

      // State 5: PAYMENT_SUCCESS (only after authoritative backend confirmation)
      setPaymentState(PAYMENT_STATES.PAYMENT_SUCCESS);

      const completeTimer = setTimeout(() => {
        onComplete?.(confirmationResult);
      }, 650);
      timersRef.current.push(completeTimer);
    } catch (err) {
      const isTimeoutLike = Boolean(
        err?.isTimeout ||
        err?.code === 'ECONNABORTED' ||
        /timeout|network error/i.test(err?.message || '')
      );
      if (isTimeoutLike) {
        // State 8/9: Do NOT blindly mark timeout as failed — reconcile first!
        setPaymentState(PAYMENT_STATES.PAYMENT_TIMEOUT);
        setErrorMessage(
          err?.message || 'Payment verification timed out. Checking your existing transaction status before allowing another attempt.'
        );
        await runReconciliationCheck();
        isBusyRef.current = false;
        return;
      }

      setErrorMessage(
        err?.response?.data?.message || err?.message || 'Payment could not be completed. No charge was made.'
      );
      setPaymentState(PAYMENT_STATES.PAYMENT_FAILED);
      isBusyRef.current = false;
    }
  };

  const handleCancelDuringPending = () => {
    if (paymentState !== PAYMENT_STATES.PAYMENT_PENDING && paymentState !== PAYMENT_STATES.PAYMENT_INITIATED) {
      return;
    }
    cancelledByUserRef.current = true;
    clearTimers();
    isBusyRef.current = false;
    setErrorMessage('Payment attempt was cancelled before completion. No charge was made.');
    setPaymentState(PAYMENT_STATES.PAYMENT_CANCELLED);
  };

  const handleReturnToMethods = () => {
    if (isBusyRef.current) return;
    setErrorMessage('');
    setFieldErrors({});
    setPaymentState(PAYMENT_STATES.METHOD_SELECTED);
  };

  const handleClose = () => {
    if (ACTIVE_LOCKED_STATES.has(paymentState)) return;
    onCancel?.();
  };

  const formattedTotal = formatMoney(amount, currency);
  const hasBreakdown = Array.isArray(priceBreakdown) && priceBreakdown.length > 0;
  const activeStepNumber =
    paymentState === PAYMENT_STATES.PAYMENT_INITIATED
      ? 1
      : paymentState === PAYMENT_STATES.PAYMENT_PENDING
        ? 2
        : paymentState === PAYMENT_STATES.PROCESSING
          ? 3
          : paymentState === PAYMENT_STATES.PAYMENT_SUCCESS
            ? 4
            : 0;

  return (
    <div
      className="fixed inset-0 z-[320] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smarttrip-demo-checkout-title"
      data-payment-state={paymentState}
    >
      <div className="w-full max-w-[880px] rounded-2xl bg-surface text-primary border border-theme-border shadow-[0_28px_90px_rgba(2,6,23,0.55)] overflow-hidden my-auto">

        {/* Commercial Razorpay-Inspired Merchant Header */}
        <div className="bg-gradient-to-r from-[#0b1f4d] via-[#13357a] to-[#1d4ed8] text-white px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="shrink-0 flex items-center">
              <BrandLogo variant="checkout" size="sm" to={null} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="smarttrip-demo-checkout-title" className="font-black text-sm sm:text-base tracking-tight leading-none text-white/95">
                  <span className="sr-only">SmartTrip </span>Checkout
                </h2>
              </div>
              <div className="flex items-center gap-2 mt-1 min-w-0">
                {airlineMeta && (
                  <AirlineLogo
                    logoUrl={airlineMeta.airlineLogoUrl}
                    airlineCode={airlineMeta.airlineCode}
                    airlineName={airlineMeta.airlineName}
                    className="w-5 h-5 rounded-md p-0.5 shrink-0"
                  />
                )}
                <p className="text-xs text-sky-100/90 truncate">
                  {bookingType} · {summaryTitle}{summarySubtitle ? ` · ${summarySubtitle}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <div className="text-right hidden sm:block bg-white/10 border border-white/15 rounded-xl px-3.5 py-1.5">
              <span className="text-[10px] uppercase tracking-wider font-bold text-sky-200/85 block">
                {t('checkout.totalPayable')}
              </span>
              <span className="text-lg font-black text-white leading-tight">{formattedTotal}</span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              disabled={ACTIVE_LOCKED_STATES.has(paymentState)}
              aria-label={t('common.close')}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 disabled:opacity-30 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Session Summary Bar */}
        <div className="px-4 py-2 sm:px-6 bg-elevated border-b border-theme-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-secondary">
            <span>{t('checkout.paymentMethods')}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="sm:hidden font-black text-accent">
              {t('checkout.totalPayable')}: {formattedTotal}
            </span>
            <span className="text-[11px] font-mono text-muted">Ref: {sessionRef}</span>
          </div>
        </div>

        {/* Mobile Expandable Order & Fare Summary */}
        {paymentState === PAYMENT_STATES.METHOD_SELECTED && (
          <div className="md:hidden border-b border-theme-border bg-page px-4 py-2.5">
            <button
              type="button"
              onClick={() => setShowSummaryMobile((v) => !v)}
              className="w-full flex items-center justify-between text-xs font-bold text-primary cursor-pointer"
            >
              <span>Order &amp; Fare Summary · {formattedTotal}</span>
              {showSummaryMobile ? <ChevronUp className="w-4 h-4 text-muted" /> : <ChevronDown className="w-4 h-4 text-muted" />}
            </button>
            {showSummaryMobile && (
              <div className="mt-2.5 pt-2.5 border-t border-theme-border space-y-1.5 text-xs">
                <div className="font-bold text-primary">{summaryTitle}</div>
                {summarySubtitle && <div className="text-secondary">{summarySubtitle}</div>}
                {hasBreakdown && (
                  <div className="space-y-1 pt-1.5">
                    {priceBreakdown.map((item, idx) => (
                      <div key={`mob_bk_${idx}`} className="flex justify-between text-[11px] text-secondary">
                        <span>{item.label}</span>
                        <span className="font-semibold text-primary">{formatMoney(item.amount, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* States 2-4: PAYMENT_INITIATED | PAYMENT_PENDING | PROCESSING */}
        {(paymentState === PAYMENT_STATES.PAYMENT_INITIATED ||
          paymentState === PAYMENT_STATES.PAYMENT_PENDING ||
          paymentState === PAYMENT_STATES.PROCESSING) && (
          <div className="p-8 sm:p-14 text-center space-y-5" data-testid="checkout-processing-view">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-brand-100 dark:border-brand-950" />
              <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-brand-600 dark:border-t-brand-400 animate-spin" />
              <div className="w-12 h-12 rounded-full bg-brand-50 dark:bg-brand-950/70 flex items-center justify-center text-accent">
                {paymentState === PAYMENT_STATES.PROCESSING ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <RefreshCw className="w-6 h-6 animate-spin" />
                )}
              </div>
            </div>

            <div>
              <span className="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-brand-50 dark:bg-brand-950/60 text-accent border border-brand-200 dark:border-brand-800">
                {paymentState === PAYMENT_STATES.PAYMENT_INITIATED
                  ? 'Payment Initiated'
                  : paymentState === PAYMENT_STATES.PAYMENT_PENDING
                    ? 'Awaiting Authorization'
                    : 'Processing Confirmation'}
              </span>
              <h3 className="text-lg sm:text-xl font-black text-primary mt-2">
                {paymentState === PAYMENT_STATES.PROCESSING
                  ? t('checkout.processingTitle')
                  : 'Confirming Payment'}
              </h3>
              <p className="text-sm text-secondary max-w-md mx-auto mt-1">{statusMessage}</p>
            </div>

            {/* 3-Step Live Progress Indicator */}
            <div className="max-w-md mx-auto grid grid-cols-3 gap-2 text-[11px] pt-1">
              {[
                { step: 1, label: 'Initiated' },
                { step: 2, label: 'Pending Auth' },
                { step: 3, label: 'Verifying' },
              ].map((item) => {
                const reached = activeStepNumber >= item.step;
                const current = activeStepNumber === item.step;
                return (
                  <div
                    key={item.step}
                    className={`px-2 py-2 rounded-xl border font-bold transition-colors ${
                      current
                        ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-500 text-accent'
                        : reached
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                          : 'bg-elevated border-theme-border text-muted'
                    }`}
                  >
                    {item.label}
                  </div>
                );
              })}
            </div>

            <div className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-xl bg-elevated border border-theme-border text-xs">
              <span className="font-bold text-primary">Payable: {formattedTotal}</span>
              {lastMethodMeta?.label && (
                <>
                  <span className="text-muted">·</span>
                  <span className="text-secondary font-medium">{lastMethodMeta.label}</span>
                </>
              )}
              <span className="text-muted">·</span>
              <span className="font-mono text-muted">{sessionRef}</span>
            </div>

            <p className="text-[11px] text-muted uppercase tracking-wider font-semibold">
              {t('checkout.processingNote')}
            </p>

            {(paymentState === PAYMENT_STATES.PAYMENT_INITIATED ||
              paymentState === PAYMENT_STATES.PAYMENT_PENDING) && (
              <div>
                <button
                  type="button"
                  onClick={handleCancelDuringPending}
                  className="text-xs font-semibold text-secondary hover:text-primary underline cursor-pointer"
                >
                  Cancel Payment Attempt
                </button>
              </div>
            )}
          </div>
        )}

        {/* State 5: PAYMENT_SUCCESS */}
        {paymentState === PAYMENT_STATES.PAYMENT_SUCCESS && (
          <div className="p-8 sm:p-14 text-center space-y-4" data-testid="checkout-success-view">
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

        {/* State 6: PAYMENT_FAILED */}
        {paymentState === PAYMENT_STATES.PAYMENT_FAILED && (
          <div className="p-8 sm:p-14 text-center space-y-5" data-testid="checkout-failed-view">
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
              <Button type="button" variant="outline" onClick={handleReturnToMethods}>
                Change Payment Method
              </Button>
              <Button type="button" onClick={handleReturnToMethods} className="font-bold">
                {t('checkout.retryPayment')}
              </Button>
            </div>
          </div>
        )}

        {/* State 7: PAYMENT_CANCELLED */}
        {paymentState === PAYMENT_STATES.PAYMENT_CANCELLED && (
          <div className="p-8 sm:p-14 text-center space-y-5" data-testid="checkout-cancelled-view">
            <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center border border-theme-border">
              <Ban className="w-8 h-8 text-secondary" />
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-elevated text-secondary border border-theme-border mb-2">
                PAYMENT CANCELLED
              </span>
              <h3 className="text-xl font-black text-primary">Payment Attempt Cancelled</h3>
              <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
                {errorMessage || 'You cancelled the payment request before authorization completed.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button type="button" variant="outline" onClick={handleClose}>
                <ArrowLeft className="w-4 h-4 mr-1.5" /> {t('checkout.backReview')}
              </Button>
              <Button type="button" onClick={handleReturnToMethods} className="font-bold">
                Choose Payment Method
              </Button>
            </div>
          </div>
        )}

        {/* States 8 & 9: PAYMENT_TIMEOUT | PAYMENT_VERIFICATION_REQUIRED */}
        {(paymentState === PAYMENT_STATES.PAYMENT_TIMEOUT ||
          paymentState === PAYMENT_STATES.PAYMENT_VERIFICATION_REQUIRED) && (
          <div className="p-8 sm:p-14 text-center space-y-5" data-testid="checkout-reconcile-view">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center border border-amber-300 dark:border-amber-800">
              {paymentState === PAYMENT_STATES.PAYMENT_TIMEOUT ? (
                <Clock className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              ) : (
                <ShieldAlert className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              )}
            </div>
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 mb-2">
                {paymentState === PAYMENT_STATES.PAYMENT_TIMEOUT
                  ? 'AUTHORIZATION DELAYED'
                  : 'VERIFICATION REQUIRED'}
              </span>
              <h3 className="text-xl font-black text-primary">
                {paymentState === PAYMENT_STATES.PAYMENT_TIMEOUT
                  ? 'Confirming Payment Status'
                  : 'Verify Existing Payment Before Retrying'}
              </h3>
              <p className="text-sm text-secondary mt-1 max-w-md mx-auto">
                {errorMessage ||
                  'A delayed response does not mean your payment failed. Check the existing payment status first to avoid duplicate charges.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              {onReconcilePayment && (
                <Button
                  type="button"
                  variant="outline"
                  isLoading={reconciling}
                  onClick={runReconciliationCheck}
                >
                  Check Payment Status
                </Button>
              )}
              <Button type="button" onClick={handleReturnToMethods} className="font-bold">
                Try Payment Again (Existing Booking)
              </Button>
              <Button type="button" variant="outline" onClick={handleClose}>
                {t('checkout.backReview')}
              </Button>
            </div>
          </div>
        )}

        {/* State 1: METHOD_SELECTED */}
        {paymentState === PAYMENT_STATES.METHOD_SELECTED && (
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
                              <span className="hidden lg:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-950/60 text-accent">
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

              {/* Order & Fare Breakdown Summary Card (Desktop) */}
              <div className="hidden md:block p-3.5 rounded-xl bg-surface border border-theme-border text-xs space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted block">
                  Order &amp; Fare Summary
                </span>
                <div className="font-bold text-primary leading-snug">{summaryTitle}</div>
                {summarySubtitle && (
                  <div className="text-[11px] text-secondary truncate">{summarySubtitle}</div>
                )}
                {hasBreakdown && (
                  <div className="pt-2 border-t border-theme-border space-y-1">
                    {priceBreakdown.map((row, idx) => (
                      <div key={`brk_${idx}`} className="flex items-center justify-between gap-2 text-[11px] text-secondary">
                        <span className="truncate">{row.label}</span>
                        <span className="font-semibold text-primary shrink-0">{formatMoney(row.amount, currency)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-theme-border flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-muted">Amount Payable</span>
                  <span className="text-sm font-black text-accent">{formattedTotal}</span>
                </div>
              </div>
            </div>

            {/* Right Payment Form Panel */}
            <div className="md:col-span-8 p-4 sm:p-6 flex flex-col justify-between space-y-5 bg-surface">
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

                {/* UPI */}
                {activeMethod === 'UPI' && (
                  <div className="space-y-4">
                    <div
                      data-testid="upi-simulation-banner"
                      className="p-3.5 rounded-xl bg-page border border-theme-border flex items-start gap-3"
                    >
                      <div className="w-9 h-9 rounded-lg bg-surface border border-theme-border flex items-center justify-center shrink-0">
                        <UpiMarkSvg className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-black text-primary">
                          <span>{t('checkout.upi.scanQr')}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-elevated border border-theme-border text-secondary">
                            No OTP / QR scan needed
                          </span>
                        </div>
                        <p className="text-[11px] text-secondary mt-1 leading-relaxed">
                          {t('checkout.upi.scanQrHint')}
                        </p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-primary text-xs uppercase tracking-wider">
                          {t('checkout.upi.chooseApp')}
                        </h4>
                        <span className="text-[11px] text-muted font-medium">
                          Selected: <strong className="text-primary">{upiApp}</strong>
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {allUpiApps.map((app) => {
                          const selected = upiApp === app.id;
                          return (
                            <button
                              key={app.id}
                              type="button"
                              disabled={!app.supported}
                              onClick={() => {
                                setUpiApp(app.id);
                                setErrorMessage('');
                                setFieldErrors({});
                              }}
                              className={`px-2.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-row sm:flex-col items-center sm:justify-center gap-2 sm:gap-1.5 text-left sm:text-center disabled:opacity-50 disabled:cursor-not-allowed ${
                                selected
                                  ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent shadow-xs ring-1 ring-brand-500/20'
                                  : 'border-theme-border bg-surface text-secondary hover:border-strong hover:text-primary'
                              }`}
                            >
                              <UpiAppLogo appId={app.id} />
                              <span className="whitespace-nowrap">{app.id}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Manual UPI Collect per NPCI Guidelines */}
                    <div className="pt-1 border-t border-theme-border">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCollectVpa((v) => !v);
                          setFieldErrors({});
                          setErrorMessage('');
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline cursor-pointer"
                      >
                        <span>{showCollectVpa ? 'Hide manual UPI ID (Collect)' : 'Or pay using UPI ID / Collect'}</span>
                        {showCollectVpa ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {showCollectVpa && (
                        <div className="mt-2.5 space-y-1.5">
                          <label htmlFor="demoUpiId" className="block text-xs font-bold text-secondary">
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
                            placeholder={allUpiApps.find((a) => a.id === upiApp)?.samplePlaceholder || 'yourname@bankhandle'}
                            className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                              fieldErrors.upiId
                                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                                : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                            }`}
                          />
                          {fieldErrors.upiId && (
                            <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                              {fieldErrors.upiId}
                            </p>
                          )}
                          <p className="text-[11px] text-muted">
                            Per NPCI retail guidelines, UPI QR / App Intent is preferred over manual VPA Collect requests.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Credit & Debit Cards */}
                {activeMethod === 'CARD' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2 bg-elevated/80 border border-theme-border px-3 py-2 rounded-xl text-[11px] text-secondary font-medium">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-accent shrink-0" />
                        <span>Visa, Mastercard, RuPay &amp; American Express</span>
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
                        <div className="flex items-center gap-1.5" data-testid="card-network-indicator">
                          {detectedNetwork && detectedNetwork.id !== 'CARD' ? (
                            <CardNetworkLogo networkId={detectedNetwork.id} />
                          ) : (
                            <div className="flex items-center gap-1">
                              <CardNetworkLogo networkId="VISA" />
                              <CardNetworkLogo networkId="MASTERCARD" />
                              <CardNetworkLogo networkId="RUPAY" />
                              <CardNetworkLogo networkId="AMEX" />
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
                      {fieldErrors.cardNumber && (
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                          {fieldErrors.cardNumber}
                        </p>
                      )}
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
                        {fieldErrors.cardExpiry && (
                          <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                            {fieldErrors.cardExpiry}
                          </p>
                        )}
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
                          placeholder={detectedNetwork?.id === 'AMEX' ? '4 digits' : '•••'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                            fieldErrors.cardCvv
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                          }`}
                        />
                        {fieldErrors.cardCvv && (
                          <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                            {fieldErrors.cardCvv}
                          </p>
                        )}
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
                      {fieldErrors.cardHolder && (
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 mt-1">
                          {fieldErrors.cardHolder}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Net Banking */}
                {activeMethod === 'NETBANKING' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-primary text-sm">{t('checkout.netbanking.heading')}</h4>
                      <span className="text-[11px] font-medium text-muted">
                        {supportedBanks.length} of {allBanks.length} banks active
                      </span>
                    </div>

                    {!bankFilter.trim() && (
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted block mb-1.5">
                          Popular Banks
                        </span>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {popularBanks.map((bank) => {
                            const selected = selectedBankCode === bank.code;
                            return (
                              <button
                                key={`pop_${bank.code}`}
                                type="button"
                                disabled={!bank.supported}
                                onClick={() => {
                                  setSelectedBankCode(bank.code);
                                  setErrorMessage('');
                                }}
                                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                  selected
                                    ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/25'
                                    : 'border-theme-border bg-surface text-primary hover:border-strong'
                                }`}
                              >
                                <BankBrandLogo bankCode={bank.code} bankName={bank.name} className="h-7 w-full max-w-[96px] px-1.5 py-1" />
                                <span className="text-[10px] font-bold truncate w-full">{bank.name}</span>
                              </button>
                            );
                          })}
                        </div>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
                      {filteredBanks.map((bank) => {
                        const selected = selectedBankCode === bank.code;
                        return (
                          <button
                            key={bank.code}
                            type="button"
                            disabled={!bank.supported}
                            onClick={() => {
                              setSelectedBankCode(bank.code);
                              setErrorMessage('');
                            }}
                            className={`px-3 py-2 rounded-xl border text-left text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BankBrandLogo bankCode={bank.code} bankName={bank.name} className="h-7 w-16 px-1.5 py-1 shrink-0" />
                              <div className="min-w-0">
                                <span className="truncate block">{bank.name}</span>
                                {!bank.supported && (
                                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                    Unavailable
                                  </span>
                                )}
                              </div>
                            </div>
                            {selected && bank.supported && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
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
                      Selected: <strong className="text-primary">{selectedBankObj?.name || 'None'}</strong> · Simulated bank authorization.
                    </p>
                  </div>
                )}

                {/* Wallets */}
                {activeMethod === 'WALLET' && (
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-primary text-sm">{t('checkout.wallet.heading')}</h4>
                      <span className="text-[11px] font-medium text-muted">
                        {allWallets.filter((w) => w.supported).length} supported wallets
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {allWallets.map((w) => {
                        const selected = selectedWallet === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            disabled={!w.supported}
                            onClick={() => {
                              setSelectedWallet(w.id);
                              setErrorMessage('');
                            }}
                            className={`px-3.5 py-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <WalletBrandLogo walletId={w.id} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold truncate">{w.id}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0 ${
                                  w.supported
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                                }`}>
                                  {w.supported ? 'Available' : 'Unavailable'}
                                </span>
                              </div>
                              <div className="text-[11px] text-muted truncate mt-0.5">{w.description}</div>
                            </div>
                            {selected && w.supported && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pay Later (Direct Mobile Number -> Simulated Processing, NO OTP) */}
                {activeMethod === 'PAYLATER' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-primary text-xs uppercase tracking-wider">
                        Select Pay Later Provider
                      </h4>
                      <span className="text-[11px] text-muted font-medium">Instant eligibility check</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {allPayLater.map((pl) => {
                        const selected = selectedPayLater === pl.id;
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            disabled={!pl.supported}
                            onClick={() => {
                              setSelectedPayLater(pl.id);
                              setErrorMessage('');
                            }}
                            className={`px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                              selected
                                ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/50 text-accent ring-1 ring-brand-500/20'
                                : 'border-theme-border bg-surface text-primary hover:border-strong'
                            }`}
                          >
                            <PayLaterBrandLogo provider={pl} />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold truncate">{pl.id}</div>
                              <div className="text-[11px] text-muted truncate">{pl.description}</div>
                            </div>
                            {selected && <Check className="w-3.5 h-3.5 text-accent shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="p-4 rounded-xl bg-page border border-theme-border space-y-2">
                      <label htmlFor="demoPayLaterMobile" className="block text-xs font-bold text-secondary">
                        Registered Mobile Number
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-2.5 rounded-xl border border-theme-border bg-elevated text-sm font-bold text-secondary shrink-0">
                          +91
                        </span>
                        <input
                          id="demoPayLaterMobile"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={payLaterMobile}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                            setPayLaterMobile(digits);
                            setFieldErrors({});
                            setErrorMessage('');
                          }}
                          placeholder="Enter 10-digit mobile number"
                          className={`w-full px-3.5 py-2.5 rounded-xl border bg-input text-sm font-mono font-semibold text-primary placeholder:text-muted focus:outline-none focus:ring-2 ${
                            fieldErrors.payLaterMobile
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-theme-border focus:border-brand-500 focus:ring-brand-500/20'
                          }`}
                        />
                      </div>
                      {fieldErrors.payLaterMobile && (
                        <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                          {fieldErrors.payLaterMobile}
                        </p>
                      )}
                      <p className="text-[11px] text-muted">
                        Enter your registered 10-digit mobile number and click Continue &amp; Pay to proceed.
                      </p>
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
                  className="font-bold text-base shadow-sm"
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    <Lock className="w-4 h-4 opacity-85 shrink-0" />
                    <span>
                      {activeMethod === 'PAYLATER'
                        ? `Continue & Pay ${formattedTotal}`
                        : t('checkout.payNow', { amount: formattedTotal })}
                    </span>
                  </span>
                </Button>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> {t('checkout.backReview')}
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
