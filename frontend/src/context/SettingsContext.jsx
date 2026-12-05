import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { translations } from '../utils/i18n';

const SettingsContext = createContext();

const normalizeTheme = (val) => (['light', 'dark', 'system'].includes(val) ? val : 'light');
const normalizeLanguage = (val) => (['en', 'hi'].includes(val) ? val : 'en');

const getSystemPrefersDark = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches;

export function SettingsProvider({ children }) {
  const [theme, setThemeState] = useState(() => normalizeTheme(localStorage.getItem('theme')));
  const [resolvedTheme, setResolvedTheme] = useState(() => {
    const initial = normalizeTheme(localStorage.getItem('theme'));
    return initial === 'system' ? (getSystemPrefersDark() ? 'dark' : 'light') : initial;
  });
  const [language, setLanguageState] = useState(() => normalizeLanguage(localStorage.getItem('language')));
  const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'INR');
  const [country, setCountry] = useState(() => localStorage.getItem('country') || 'India');
  const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('reducedMotion') === 'true');
  const [textScale, setTextScale] = useState(() => localStorage.getItem('textScale') || 'normal');

  const setTheme = useCallback((next) => setThemeState(normalizeTheme(next)), []);
  const setLanguage = useCallback((next) => setLanguageState(normalizeLanguage(next)), []);

  // Persist user preferences & keep document attributes synchronized
  useEffect(() => {
    localStorage.setItem('theme', theme);
    localStorage.setItem('language', language);
    localStorage.setItem('currency', currency);
    localStorage.setItem('country', country);
    localStorage.setItem('reducedMotion', String(reducedMotion));
    localStorage.setItem('textScale', textScale);

    const root = window.document.documentElement;
    root.lang = language;
    root.classList.toggle('reduce-motion', Boolean(reducedMotion));
    root.classList.toggle('text-scale-large', textScale === 'large');
  }, [theme, language, currency, country, reducedMotion, textScale]);

  // Apply light/dark/system theme and listen for live OS changes in system mode
  useEffect(() => {
    const root = window.document.documentElement;

    const applyMode = (mode) => {
      const effective = mode === 'system' ? (getSystemPrefersDark() ? 'dark' : 'light') : mode;
      root.classList.remove('light', 'dark');
      root.classList.add(effective);
      root.setAttribute('data-theme', effective);
      root.style.colorScheme = effective;
      setResolvedTheme(effective);
    };

    applyMode(theme);

    if (theme !== 'system' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = () => applyMode('system');

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleOsChange);
      return () => mediaQuery.removeEventListener('change', handleOsChange);
    }
    mediaQuery.addListener?.(handleOsChange);
    return () => mediaQuery.removeListener?.(handleOsChange);
  }, [theme]);

  /**
   * Centralized translation helper with English fallback & `{var}` / `{{var}}` interpolation.
   */
  const t = useCallback(
    (key, varsOrFallback) => {
      const langDict = translations[language] || {};
      const enDict = translations.en || {};
      let template = langDict[key] ?? enDict[key];

      if (template === undefined) {
        if (typeof varsOrFallback === 'string') return varsOrFallback;
        return key;
      }

      if (varsOrFallback && typeof varsOrFallback === 'object') {
        template = String(template).replace(/\{\{?(\w+)\}?\}/g, (match, token) =>
          Object.prototype.hasOwnProperty.call(varsOrFallback, token) ? String(varsOrFallback[token]) : match
        );
      }

      return template;
    },
    [language]
  );

  const formatMoney = useCallback(
    (amount, currencyCode) => {
      const code = String(currencyCode || currency || 'INR').toUpperCase();
      const numericAmount = Number(amount);
      const value = Number.isFinite(numericAmount) ? numericAmount : 0;
      const locale = code === 'INR' ? (language === 'hi' ? 'hi-IN' : 'en-IN') : language === 'hi' ? 'hi-IN' : undefined;
      try {
        return new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: code,
          currencyDisplay: code === 'INR' ? 'symbol' : 'code',
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value);
      } catch {
        return `${code} ${value.toFixed(2)}`;
      }
    },
    [currency, language]
  );

  const formatCurrency = useCallback(
    (amount, currencyCode) => formatMoney(amount, currencyCode || currency),
    [formatMoney, currency]
  );

  const value = {
    theme,
    resolvedTheme,
    setTheme,
    language,
    setLanguage,
    currency,
    setCurrency,
    country,
    setCountry,
    reducedMotion,
    setReducedMotion,
    textScale,
    setTextScale,
    t,
    formatCurrency,
    formatMoney,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
