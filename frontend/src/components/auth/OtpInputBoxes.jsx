import React, { useRef, useEffect } from 'react';

/**
 * OtpInputBoxes
 *
 * Polished 6-digit OTP input with:
 * - Immediate, lag-free digit entry with subtle scale/fade pop
 * - Automatic focus advancement to the next box
 * - Full clipboard paste support (6 digits)
 * - Intelligent Backspace handling (clears current box or jumps back)
 * - Arrow-key navigation & digit replacement
 * - Explicit verification states:
 *     - idle: neutral border and background
 *     - typing: blue focus border & subtle glow
 *     - verifying: smooth orbit animation across boxes
 *     - success: all boxes transition to emerald green with a subtle pulse
 *     - error: all boxes transition to red with an error shake, keeping entered digits for correction
 * - Respects prefers-reduced-motion
 */
export default function OtpInputBoxes({
  otpValues = ['', '', '', '', '', ''],
  setOtpValues,
  demoOtp = null,
  otpVisualState = 'idle', // 'idle' | 'typing' | 'verifying' | 'success' | 'error'
  setOtpVisualState,
  onErrorClear,
  disabled = false,
  autoFocus = true,
}) {
  const inputRefs = useRef([]);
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

    // Filter only numeric input
    const cleanDigits = rawValue.replace(/\D/g, '');
    if (!cleanDigits && rawValue !== '') return;

    // Support typing over an existing character
    const digit = cleanDigits.slice(-1);

    const newValues = [...otpValues];
    newValues[index] = digit;
    setOtpValues(newValues);
    if (demoOtpDigits && digit && digit !== demoOtpDigits[index]) {
      triggerDigitErrorAnimation(index);
    }

    if (onErrorClear) onErrorClear();
    if (setOtpVisualState) setOtpVisualState('typing');

    // Auto-advance to next box if digit was entered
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
        // Clear current box
        newValues[index] = '';
        setOtpValues(newValues);
      } else if (index > 0) {
        // Jump back and clear previous box
        newValues[index - 1] = '';
        setOtpValues(newValues);
        inputRefs.current[index - 1]?.focus();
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
    <>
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

        @keyframes otpShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(3px); }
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
          .otp-anim-shake,
          .otp-anim-pop,
          .otp-anim-orbit,
          .otp-anim-pulse {
            animation: none !important;
            transition: none !important;
          }
        }
      `}</style>

      <div
        className={`relative mx-auto mb-5 flex max-w-[320px] justify-center gap-1.5 sm:gap-2 ${
          isError ? 'otp-anim-shake' : ''
        }`}
        style={
          isError
            ? {
                animation: 'otpShake 480ms cubic-bezier(.36,.07,.19,.97)',
              }
            : undefined
        }
      >
        {otpValues.map((value, index) => {
          const isFilled = Boolean(value);
          const isDigitCorrect = Boolean(demoOtpDigits && isFilled && value === demoOtpDigits[index]);
          const isDigitIncorrect = Boolean(demoOtpDigits && isFilled && !isDigitCorrect);
          const isDigitSuccess = isSuccess || (isDemoComplete && !isError);
          const isNeutral = !demoOtpDigits && !isSuccess && !isError;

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
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                className={`h-full w-full rounded-[11px] border text-center text-lg font-black outline-none transition-[background-color,border-color,box-shadow,transform] duration-200 ${
                  isError
                    ? 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 shadow-[0_0_0_3px_rgba(239,68,68,0.14)]'
                    : isDigitSuccess
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-[0_0_0_3px_rgba(16,185,129,0.18)] otp-anim-pulse'
                    : isDigitIncorrect
                    ? 'border-red-400 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 shadow-[0_0_0_3px_rgba(239,68,68,0.14)]'
                    : isDigitCorrect
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 shadow-[0_0_0_3px_rgba(16,185,129,0.14)] otp-anim-pulse'
                    : isNeutral
                    ? 'border-theme-border bg-input text-primary shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:border-brand-500 focus:bg-surface focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12),0_0_16px_rgba(37,99,235,0.16)]'
                    : isFilled
                    ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 shadow-[0_4px_14px_rgba(37,99,235,0.12)]'
                    : 'border-theme-border bg-input text-primary shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:border-brand-500 focus:bg-surface focus:shadow-[0_0_0_3px_rgba(37,99,235,0.12),0_0_16px_rgba(37,99,235,0.16)]'
                }`}
                style={
                  isSuccess || (isDemoComplete && !isError)
                    ? {
                        animation: 'successPulse 420ms ease-out both',
                      }
                    : isFilled && !isVerifying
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
    </>
  );
}
