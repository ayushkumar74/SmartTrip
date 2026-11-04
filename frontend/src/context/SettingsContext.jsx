import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../utils/i18n';

const SettingsContext = createContext();

export function SettingsProvider({ children }) {
 const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
 const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en');
 const [currency, setCurrency] = useState(() => localStorage.getItem('currency') || 'INR');
 const [country, setCountry] = useState(() => localStorage.getItem('country') || 'India');
 const [reducedMotion, setReducedMotion] = useState(() => localStorage.getItem('reducedMotion') === 'true');
 const [textScale, setTextScale] = useState(() => localStorage.getItem('textScale') || 'normal');

 useEffect(() => {
 localStorage.setItem('theme', theme);
 localStorage.setItem('language', language);
 localStorage.setItem('currency', currency);
 localStorage.setItem('country', country);
 localStorage.setItem('reducedMotion', String(reducedMotion));
 localStorage.setItem('textScale', textScale);

 // Apply theme
 const root = window.document.documentElement;
 root.classList.remove('light', 'dark');

 const applySystemTheme = () => {
   const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
   root.classList.remove('light', 'dark');
   root.classList.add(isDark ? 'dark' : 'light');
 };

 if (theme === 'system') {
   applySystemTheme();
   const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
   mediaQuery.addEventListener('change', applySystemTheme);
   return () => mediaQuery.removeEventListener('change', applySystemTheme);
 } else {
   root.classList.add(theme);
 }

 // Apply accessibility modifiers
 if (reducedMotion) {
   root.classList.add('reduce-motion');
 } else {
   root.classList.remove('reduce-motion');
 }

 if (textScale === 'large') {
   root.classList.add('text-scale-large');
 } else {
   root.classList.remove('text-scale-large');
 }
 }, [theme, language, currency, country, reducedMotion, textScale]);

 // Translation function
 const t = (key) => {
 return translations[language]?.[key] || translations['en']?.[key] || key;
 };

 const formatMoney = (amount, currencyCode) => {
  const code = String(currencyCode || currency || 'INR').toUpperCase();
  const numericAmount = Number(amount);
  const value = Number.isFinite(numericAmount) ? numericAmount : 0;
  const locale = code === 'INR' ? 'en-IN' : undefined;
  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      currencyDisplay: code === 'INR' ? 'symbol' : 'code',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
    return formatted;
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
 };

 // Keep live-provider currencies authoritative; catalog providers return INR.
 const formatCurrency = (amount, currencyCode) => formatMoney(amount, currencyCode || currency);

 const value = {
 theme,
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
 formatMoney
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
