import React, { useRef, useEffect } from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * OtpInputBoxes
 *
 * Polished 6-digit OTP input with:
 * - Immediate, lag-free digit entry with subtle scale/fade pop
 * - Automatic focus advancement to the next box
 * - Full clipboard paste support (6 digits)
 * - Intelligent Backspace & Delete handling
 * - Arrow-key navigation & digit replacement
 * - Supports both:
 *     1) Development/Demo mode (when `demoOtp` is provided): live per-digit feedback
 *        (correct = green, incorrect = red + subtle shake, empty = neutral, all correct = emerald success)
 *     2) Production / live SMTP mode (`demoOtp = null`): backend-authoritative group-level
 *        verification states (never leaks individual digits)
 *     - Full group error highlighting, shake, & inline `role="alert"` error message below boxes
 * - Respects prefers-reduced-motion
 */
export default function OtpInputBoxes({
  otpValues = ['', '', '', '', '', ''],
  setOtpValues,
  demoOtp = null,
  otpVisualState = 'idle', // 'idle' | 'typing' | 'verifying' | 'success' | 'error'
  setOtpVisualState,
  onErrorClear,
  errorMessage = '',
  errorId = 'otp-group-error',
  disabled = false,
  autoFocus = true,
}) {
  const inputRefs = useRef([]);
  const groupRef = useRef(null);
  const demoOtpDigits = /^\d{6}$/.test(String(demoOtp ?? '')) ? String(demoOtp) : null;
  const isDemoComplete = Boolean(demoOtpDigits && otpValues.join('') === demoOtpDigits);

  // Auto focus first empty box on mount
  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => {
      const firstEmptyIndex = otpValues.findIndex((val) => !val);
      const targetIndex = firstEmptyIndex === -1 ? 0 : firstEmptyIndex;
      inputRefs.current[targetIndex]?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  const isVerifying = otpVisualState === 'verifying';
  const isSuccess = otpVisualState === 'success';
  const isError = otpVisualState === 'error';
  const isDisabled = disabled || isVerifying || isSuccess;

  // Trigger group shake cleanly on transitions into error state without remounting inputs
  useEffect(() => {
    if (!isError || !groupRef.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    groupRef.current.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'cubic-bezier(.36,.07,.19,.97)' }
    );
  }, [isError, errorMessage]);

  const triggerDigitErrorAnimation = (index) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    inputRefs.current[index]?.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 300, easing: 'ease-in-out' }
    );
  };

  const animateIncorrectDemoDigits = (values) => {
    if (!demoOtpDigits) return;
    values.forEach((digit, index) => {
      if (digit && digit !== demoOtpDigits[index]) {
        triggerDigitErrorAnimation(index);
      }
    });
  };

  const handleDigitChange = (index, rawValue) => {
    if (isDisabled) return;

    const cleanDigits = rawValue.replace(/\D/g, '');
    if (!cleanDigits && rawValue !== '') return;

    const digit = cleanDigits.slice(-1);

    const newValues = [...otpValues];
    newValues[index] = digit;
    setOtpValues(newValues);

    if (demoOtpDigits && digit && digit !== demoOtpDigits[index]) {
      triggerDigitErrorAnimation(index);
    }

    if (onErrorClear) onErrorClear();
    if (setOtpVisualState) setOtpVisualState('typing');

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
    }
  };

  const handleKeyDown = (index, e) => {
    if (isDisabled) return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      const newValues = [...otpValues];

      if (newValues[index]) {
        newValues[index] = '';
        setOtpValues(newValues);
      } else if (index > 0) {
        newValues[index - 1] = '';
        setOtpValues(newValues);
        inputRefs.current[index - 1]?.focus();
      }

      if (setOtpVisualState) setOtpVisualState('typing');
      if (onErrorClear) onErrorClear();
      return;
    }

    if (e.key === 'Delete') {
      e.preventDefault();
      const newValues = [...otpValues];
      if (newValues[index]) {
        newValues[index] = '';
        setOtpValues(newValues);
      }
      if (setOtpVisualState) setOtpVisualState('typing');
      if (onErrorClear) onErrorClear();
      return;
    }

    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
      inputRefs.current[index - 1]?.select();
      return;
    }

    if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
      return;
    }

    // Re-typing the exact same digit into an already-filled box clears error & advances cleanly
    if (
      /^\d$/.test(e.key) &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      otpValues[index] === e.key
    ) {
      e.preventDefault();
      if (onErrorClear) onErrorClear();
      if (setOtpVisualState) setOtpVisualState('typing');
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
        inputRefs.current[index + 1]?.select();
      }
    }
  };

  const handlePaste = (e) => {
    if (isDisabled) return;
    e.preventDefault();

    const pastedText = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pastedText) return;

    const newValues = ['', '', '', '', '', ''];
    for (let i = 0; i < pastedText.length; i++) {
      newValues[i] = pastedText[i];
    }
    setOtpValues(newValues);
    animateIncorrectDemoDigits(newValues);

    if (onErrorClear) onErrorClear();
    if (setOtpVisualState) setOtpVisualState('typing');

    const nextIndex = Math.min(pastedText.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  return (
    <div className="mb-5">
      <style>{`
        @keyframes digitPop {
          0% {
            transform: scale(0.82);
            opacity: 0.5;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes successPulse {
          0% {
            transform: scale(0.97);
          }
          50% {
            transform: scale(1.03);
          }
          100% {
            transform: scale(1);
          }
        }

        @keyframes otpOrbitOne {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          50% { transform: translate3d(-8px, -6px, 0) scale(.94); opacity: .82; }
          100% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
        }

        @keyframes otpOrbitTwo {
          0% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
          50% { transform: translate3d(8px, -6px, 0) scale(.94); opacity: .82; }
          100% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
        }

        @media (prefers-reduced-motion: reduce) {
          .otp-anim-pop,
          .otp-anim-orbit,
          .otp-anim-pulse {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div
        ref={groupRef}
        role="group"
        aria-label="6-digit verification code"
        aria-invalid={isError ? 'true' : 'false'}
        aria-describedby={errorMessage ? errorId : undefined}
        className={`relative mx-auto flex max-w-[320px] justify-center gap-1.5 sm:gap-2 rounded-2xl transition-colors ${
          isError ? 'p-1.5 bg-red-50/70 dark:bg-red-950/25 border border-red-300/80 dark:border-red-800/60' : ''
        }`}
      >
        {otpValues.map((value, index) => {
          const isFilled = Boolean(value);
          const isDigitCorrect = Boolean(demoOtpDigits && isFilled && value === demoOtpDigits[index]);
          const isDigitIncorrect = Boolean(demoOtpDigits && isFilled && !isDigitCorrect);
          const isDigitSuccess = isSuccess || (isDemoComplete && !isError && !isVerifying);

          return (
            <div
              key={index}
              className={`relative h-12 w-10 sm:h-13 sm:w-11 ${
                isVerifying ? 'otp-anim-orbit' : ''
              }`}
              style={
                isVerifying
                  ? {
                      animation: `${index % 2 === 0 ? 'otpOrbitOne' : 'otpOrbitTwo'} 900ms ease-in-out infinite`,
                      animationDelay: `${index * 50}ms`,
                    }
                  : undefined
              }
            >
              <input
                ref={(el) => (inputRefs.current[index] = el)}
                id={`otp-input-${index}`}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={value}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                onFocus={(e) => e.target.select()}
                disabled={isDisabled}
                aria-label={`OTP digit ${index + 1}`}
                aria-invalid={isError || isDigitIncorrect ? 'true' : 'false'}
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                className={`h-full w-full rounded-[11px] text-center text-lg font-black outline-none transition-[background-color,border-color,box-shadow,transform] duration-200 ${
                  isError
                    ? 'border-2 border-red-500 bg-red-50 dark:bg-red-950/45 dark:border-red-500 text-red-700 dark:text-red-300 shadow-[0_0_0_3px_rgba(239,68,68,0.16)] focus:border-red-600 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.24)]'
                    : isDigitSuccess
                    ? 'border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-[0_0_0_3px_rgba(16,185,129,0.18)] otp-anim-pulse'
                    : isDigitIncorrect
                    ? 'border-2 border-red-500 bg-red-50 dark:bg-red-950/45 dark:border-red-500 text-red-700 dark:text-red-300 shadow-[0_0_0_3px_rgba(239,68,68,0.16)] focus:border-red-600 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.24)]'
                    : isDigitCorrect
                    ? 'border-2 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-[0_0_0_3px_rgba(16,185,129,0.14)] otp-anim-pulse'
                    : isFilled
                    ? 'border border-brand-500 bg-brand-50/60 dark:bg-brand-950/35 text-primary shadow-[0_2px_10px_rgba(37,99,235,0.10)] focus:border-brand-600 focus:bg-surface focus:shadow-[0_0_0_3px_rgba(37,99,235,0.16)]'
                    : 'border border-theme-border bg-input text-primary shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:border-brand-500 focus:bg-surface focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12),0_0_16px_rgba(37,99,235,0.16)]'
                }`}
                style={
                  isDigitSuccess
                    ? {
                        animation: 'successPulse 420ms ease-out both',
                      }
                    : isFilled && !isVerifying && !isError
                    ? {
                        animation: 'digitPop 180ms ease-out both',
                      }
                    : undefined
                }
              />
            </div>
          );
        })}
      </div>

      {errorMessage && (
        <div
          id={errorId}
          role="alert"
          aria-live="assertive"
          className="mx-auto mt-3 flex max-w-[320px] items-start gap-2 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50/95 dark:bg-red-950/50 px-3 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 shadow-xs animate-in fade-in slide-in-from-top-1"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span className="flex-1 leading-relaxed">{errorMessage}</span>
        </div>
      )}
    </div>
  );
}
