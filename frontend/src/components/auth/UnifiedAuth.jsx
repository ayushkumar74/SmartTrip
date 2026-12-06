import React, {
  useState,
  useRef,
  useEffect,
} from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { authService } from '../../services/auth.service';
import AuthLayout from '../layout/AuthLayout';
import OtpInputBoxes from './OtpInputBoxes';
import { formatOtpErrorMessage } from '../../utils/otpFeedback';
import Input from '../ui/Input';
import Button from '../ui/Button';
import {
  Phone,
  Mail,
  User,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

const COUNTRY_CODES = [
  { code: '+91', flag: '🇮🇳', name: 'India' },
  { code: '+1',  flag: '🇺🇸', name: 'USA/Canada' },
  { code: '+44', flag: '🇬🇧', name: 'UK' },
  { code: '+971', flag: '🇦🇪', name: 'UAE' },
  { code: '+61', flag: '🇦🇺', name: 'Australia' },
  { code: '+65', flag: '🇸🇬', name: 'Singapore' },
];

export default function UnifiedAuth({
  isModal = false,
  onClose,
  initialConfig,
}) {
  const {
    loginWithGoogle,
    loginWithOtp,
    completeProfile,
    refreshUser,
  } = useAuth();
  const { t } = useSettings();

  const navigate = useNavigate();
  const location = useLocation();

  // Step state: 'input' | 'otp' | 'profile'
  const [step, setStep] = useState('input');

  // Input mode: 'phone' | 'email'
  const [inputMode, setInputMode] = useState('phone');

  // Step 1: Identifier fields
  const [callingCode, setCallingCode] = useState('+91');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [emailInput, setEmailInput] = useState('');

  // Step 2: OTP fields
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpVisualState, setOtpVisualState] = useState('idle'); // 'idle' | 'typing' | 'verifying' | 'success' | 'error'
  const [countdown, setCountdown] = useState(0);
  const [isDemo, setIsDemo] = useState(false);
  const [testOtp, setTestOtp] = useState(null);

  // Step 3: Profile fields (name only)
  const [fullName, setFullName] = useState('');

  // Common UI states
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const attemptIdRef = useRef(0);
  const countdownRef = useRef(null);
  const successTimerRef = useRef(null);

  // Initialize from initialConfig or location.state
  useEffect(() => {
    const config = initialConfig || location.state;
    if (config?.email) {
      setEmailInput(config.email);
      setInputMode('email');
    }
    if (config?.phone) {
      setPhoneNumber(config.phone);
      setInputMode('phone');
    }
    if (config?.mode === 'otp_verify') {
      setStep('otp');
      startCountdown(60);
    }
  }, [initialConfig, location.state]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearInterval(countdownRef.current);
      clearTimeout(successTimerRef.current);
    };
  }, []);

  // Countdown timer for OTP resend
  const startCountdown = (seconds = 60) => {
    clearInterval(countdownRef.current);
    setCountdown(seconds);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Derive current identifier
  const getIdentifier = () => {
    if (inputMode === 'phone') {
      const cleanPhone = phoneNumber.replace(/\D/g, '');
      return `${callingCode}${cleanPhone}`;
    }
    return emailInput.trim().toLowerCase();
  };

  const getErrorMessage = (err, fallback) =>
    typeof err?.response?.data === 'string'
      ? err.response.data
      : err?.response?.data?.message || err?.message || fallback;

  // Finish authentication (close modal or redirect)
  const finishAuth = () => {
    if (isModal && onClose) {
      onClose();
    } else {
      navigate('/dashboard');
    }
  };

  /* ────────────────── Step 1: Send OTP ────────────────── */
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError(null);

    const identifier = getIdentifier();

    if (inputMode === 'phone') {
      const digits = phoneNumber.replace(/\D/g, '');
      if (digits.length < 8 || digits.length > 15) {
        setError('Please enter a valid mobile number (8-15 digits).');
        return;
      }
    } else {
      if (!emailInput || !emailInput.includes('@') || !emailInput.includes('.')) {
        setError('Please enter a valid email address.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await authService.requestOtp(identifier, 'LOGIN');
      const demoMode = Boolean(res?.data?.isDemo);
      setIsDemo(demoMode);
      setTestOtp(demoMode ? (res?.data?.testOtp || null) : null);
      setOtpValues(['', '', '', '', '', '']);
      setOtpVisualState('idle');
      setStep('otp');
      startCountdown(60);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to send verification code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  /* ────────────────── Step 2: Verify OTP ────────────────── */
  const handleVerifyOtp = async (e) => {
    if (e) e.preventDefault();

    const otp = otpValues.join('');
    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      setOtpVisualState('error');
      return;
    }

    const currentAttempt = ++attemptIdRef.current;
    setLoading(true);
    setError(null);
    setOtpVisualState('verifying');

    const identifier = getIdentifier();

    try {
      const res = await loginWithOtp(identifier, otp, 'LOGIN');

      if (currentAttempt !== attemptIdRef.current) return;

      setOtpVisualState('success');
      clearInterval(countdownRef.current);

      const isNew = Boolean(res?.data?.isNewUser);
      const isIncomplete = Boolean(res?.data?.profileIncomplete);
      const userObj = res?.data?.user;
      const needsName = isNew || isIncomplete || !userObj?.name || userObj?.name === 'Traveler' || userObj?.name.includes('@');

      successTimerRef.current = setTimeout(() => {
        if (needsName) {
          // Proceed to Step 3: Complete profile (enter name)
          setStep('profile');
          setLoading(false);
        } else {
          finishAuth();
        }
      }, 500);
    } catch (err) {
      if (currentAttempt !== attemptIdRef.current) return;
      setError(formatOtpErrorMessage(getErrorMessage(err, '')));
      setOtpVisualState('error');
      setLoading(false);
    }
  };

  /* ────────────────── Resend OTP ────────────────── */
  const handleResendOtp = async () => {
    if (countdown > 0 || loading) return;
    setError(null);
    setLoading(true);

    const identifier = getIdentifier();
    try {
      const res = await authService.requestOtp(identifier, 'LOGIN');
      const demoMode = Boolean(res?.data?.isDemo);
      setIsDemo(demoMode);
      setTestOtp(demoMode ? (res?.data?.testOtp || null) : null);
      setOtpValues(['', '', '', '', '', '']);
      setOtpVisualState('idle');
      startCountdown(60);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to resend code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  /* ────────────────── Auto-fill Demo OTP ────────────────── */
  const handleFillDemoOtp = () => {
    if (!testOtp) return;
    const digits = testOtp.toString().split('').slice(0, 6);
    while (digits.length < 6) digits.push('');
    setOtpValues(digits);
    setError(null);
    setOtpVisualState('typing');
  };

  /* ────────────────── Step 3: Complete Profile ────────────────── */
  const handleCompleteProfile = async (e) => {
    if (e) e.preventDefault();
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await completeProfile({ name: fullName.trim() });
      await refreshUser();
      finishAuth();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save profile. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  /* ────────────────── Google OAuth ────────────────── */
  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse?.credential) {
      setError('Google sign-in did not return an ID token. Please check that this origin is authorized in Google Cloud Console.');
      return;
    }

    try {
      setError(null);
      setLoading(true);

      const res = await loginWithGoogle(credentialResponse.credential);

      // Enforce email OTP if required by backend policy
      if (res?.data?.requiresOtp) {
        setEmailInput(res.data.email);
        setInputMode('email');
        setStep('otp');
        const demoMode = Boolean(res?.data?.isDemo);
        setIsDemo(demoMode);
        setTestOtp(demoMode ? (res?.data?.testOtp || null) : null);
        setOtpValues(['', '', '', '', '', '']);
        setOtpVisualState('idle');
        startCountdown(60);
        return;
      }

      if (res?.data?.user) {
        const user = res.data.user;
        const needsName = !user.name || user.name === 'Traveler' || user.name.includes('@');
        if (needsName) {
          setStep('profile');
        } else {
          finishAuth();
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const isGoogleConfigured =
    import.meta.env.VITE_GOOGLE_CLIENT_ID &&
    import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'your_google_client_id_here' &&
    !import.meta.env.VITE_GOOGLE_CLIENT_ID.includes('placeholder');

  /* ────────────────── RENDER ────────────────── */
  return (
    <AuthLayout isModal={isModal} onClose={onClose}>
      <div className="w-full max-w-sm mx-auto">

        {/* Global Error Alert (non-OTP steps; OTP step renders error inline with boxes) */}
        {error && step !== 'otp' && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50/90 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 animate-in fade-in slide-in-from-top-1"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span className="flex-1 leading-relaxed font-medium">{error}</span>
          </div>
        )}

        {/* ══════════════════ STEP 1: Phone / Email Input ══════════════════ */}
        {step === 'input' && (
          <div className="animate-in fade-in duration-300">
            {/* Header */}
            <div className="mb-5 text-center">
              <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight">
                {t('auth.title')}
              </h1>
              <p className="mt-1 text-xs text-secondary">
                {t('auth.subtitle')}
              </p>
            </div>

            {/* Input Mode Tabs: Mobile vs Email */}
            <div className="mb-4 flex rounded-xl bg-elevated p-1 border border-theme-border">
              <button
                type="button"
                onClick={() => {
                  setInputMode('phone');
                  setError(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer ${
                  inputMode === 'phone'
                    ? 'bg-surface text-accent shadow-sm'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <Phone className="h-3.5 w-3.5" />
                {t('auth.phoneTab')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode('email');
                  setError(null);
                }}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer ${
                  inputMode === 'email'
                    ? 'bg-surface text-accent shadow-sm'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                {t('auth.emailTab')}
              </button>
            </div>

            <form onSubmit={handleSendOtp} className="space-y-4">
              {inputMode === 'phone' ? (
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1.5">
                    {t('auth.mobileLabel')}
                  </label>
                  <div className="flex gap-2">
                    {/* Country Calling Code Selector */}
                    <div className="relative shrink-0">
                      <select
                        value={callingCode}
                        onChange={(e) => setCallingCode(e.target.value)}
                        className="h-11 sm:h-12 appearance-none rounded-xl border border-theme-border bg-input px-2.5 sm:px-3 pr-7 text-xs sm:text-sm font-semibold text-primary shadow-sm transition-colors hover:border-strong focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 cursor-pointer"
                        aria-label="Country calling code"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted text-[10px]">
                        ▼
                      </div>
                    </div>

                    {/* Phone Number Input with electric rotating border */}
                    <div className="flex-1">
                      <Input
                        type="tel"
                        inputMode="numeric"
                        variant="auth"
                        value={phoneNumber}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^\d\s]/g, '');
                          setPhoneNumber(val);
                          if (error) setError(null);
                        }}
                        placeholder={t('auth.mobilePlaceholder')}
                        maxLength={15}
                        required
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <Input
                    label={t('auth.emailLabel')}
                    type="email"
                    variant="auth"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={t('auth.emailPlaceholder')}
                    required
                  />
                </div>
              )}

              {/* Primary Continue CTA */}
              <Button
                type="submit"
                variant="auth"
                fullWidth
                isLoading={loading}
                className="mt-2"
              >
                {t('auth.continue')}
              </Button>
            </form>

            {/* Divider */}
            {isGoogleConfigured && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-theme-border" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    {t('auth.orContinueWith')}
                  </span>
                  <div className="h-px flex-1 bg-theme-border" />
                </div>

                {/* Google Icon-Only Button */}
                <div
                  className="flex justify-center items-center"
                  role="group"
                  aria-label="Sign in with Google"
                >
                  <div
                    className="relative inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-theme-border bg-surface shadow-sm transition-all duration-200 hover:border-strong hover:shadow-md hover:scale-105 active:scale-95 focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-2"
                    title="Sign in with Google"
                  >
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setError('Google sign-in failed. If running locally, ensure this origin is listed in Google Cloud Console Authorized JavaScript origins.')}
                      type="icon"
                      shape="circle"
                      size="large"
                      theme="outline"
                      useOneTap={false}
                      containerProps={{ 'aria-label': 'Sign in with Google' }}
                    />
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute z-10 h-5 w-5"
                      viewBox="0 0 24 24"
                    >
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.05 5.05 0 0 1-2.2 3.31v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88l3.69-2.84Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.36c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.85 6.06l3.69 2.84c.87-2.6 3.3-4.54 6.16-4.54Z"
                      />
                    </svg>
                  </div>
                </div>
              </>
            )}

            {/* Legal terms disclaimer */}
            <p className="mt-5 text-center text-[11px] leading-relaxed text-muted">
              {t('footer.termsOfService')} &amp; {t('footer.privacyPolicy')}
            </p>
          </div>
        )}

        {/* ══════════════════ STEP 2: OTP Verification ══════════════════ */}
        {step === 'otp' && (
          <div className="animate-in fade-in duration-300">
            {/* Header */}
            <div className="mb-4 text-center">
              <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight">
                {t('auth.verifyTitle')}
              </h1>
              <p className="mt-1 text-xs text-secondary">
                {t('auth.otpSentTo', { target: getIdentifier() })}
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-elevated px-3 py-1 text-xs font-bold text-primary border border-theme-border">
                <span>{getIdentifier()}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('input');
                    setError(null);
                    setOtpValues(['', '', '', '', '', '']);
                    setOtpVisualState('idle');
                  }}
                  className="ml-1 text-[11px] font-semibold text-accent hover:text-accent-hover underline cursor-pointer"
                >
                  {t('common.edit')}
                </button>
              </div>
            </div>

            {/* Demo Mode Badge */}
            {isDemo && testOtp && (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                <div className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Demo OTP: <strong className="font-mono text-sm tracking-widest">{testOtp}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={handleFillDemoOtp}
                  className="rounded-lg bg-amber-200/70 dark:bg-amber-800/60 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-300 transition-colors cursor-pointer"
                >
                  {t('auth.autoFillOtp', { otp: testOtp })}
                </button>
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <OtpInputBoxes
                otpValues={otpValues}
                setOtpValues={setOtpValues}
                demoOtp={isDemo ? testOtp : null}
                otpVisualState={otpVisualState}
                setOtpVisualState={setOtpVisualState}
                onErrorClear={() => setError(null)}
                errorMessage={error || ''}
                disabled={loading}
                autoFocus={true}
              />

              <Button
                type="submit"
                variant="auth"
                fullWidth
                isLoading={loading || otpVisualState === 'verifying'}
                disabled={otpValues.join('').length !== 6 || loading}
              >
                {otpVisualState === 'success' ? (
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    {t('profile.verified')}!
                  </span>
                ) : (
                  t('auth.verifyContinue')
                )}
              </Button>
            </form>

            {/* Resend and Countdown */}
            <div className="mt-4 text-center text-xs">
              {countdown > 0 ? (
                <span className="font-medium text-muted">
                  {t('auth.resendIn', { seconds: countdown.toString().padStart(2, '0') })}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={loading}
                  className="font-bold text-accent hover:text-accent-hover transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t('auth.resendOtp')}
                </button>
              )}
            </div>

            {/* Back button */}
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setError(null);
                  setOtpValues(['', '', '', '', '', '']);
                  setOtpVisualState('idle');
                }}
                className="inline-flex items-center gap-1 text-xs text-muted hover:text-primary transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                {t('auth.changeMethod')}
              </button>
            </div>
          </div>
        )}

        {/* ══════════════════ STEP 3: Complete Profile ══════════════════ */}
        {step === 'profile' && (
          <div className="animate-in fade-in duration-300">
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 dark:bg-brand-950/60 text-accent border border-brand-200 dark:border-brand-800/50">
                <User className="h-6 w-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-primary tracking-tight">
                {t('auth.completeProfileTitle')}
              </h1>
              <p className="mt-1 text-xs text-secondary">
                {t('auth.completeProfileSub')}
              </p>
            </div>

            <form onSubmit={handleCompleteProfile} className="space-y-4">
              <div>
                <Input
                  label={t('auth.fullNameLabel')}
                  type="text"
                  variant="auth"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={t('auth.fullNamePlaceholder')}
                  required
                  autoFocus
                />
              </div>

              <Button
                type="submit"
                variant="auth"
                fullWidth
                isLoading={loading}
                className="mt-2"
              >
                {t('auth.saveContinue')}
              </Button>
            </form>
          </div>
        )}

      </div>
    </AuthLayout>
  );
}
