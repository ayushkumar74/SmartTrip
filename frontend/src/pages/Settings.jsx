import React, { useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/user.service';
import { Card, CardHeader, CardContent } from '../components/ui/Card';
import { 
  Palette, 
  Globe, 
  DollarSign, 
  Bell, 
  Shield, 
  User, 
  Map, 
  Accessibility, 
  Database, 
  Info, 
  Loader2, 
  Check, 
  Sun, 
  Moon, 
  Monitor, 
  Lock, 
  Copy, 
  LogOut, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Plane,
  ChevronRight
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const preferenceDefaults = {
  bookingNotifications: true,
  paymentNotifications: true,
  tripNotifications: true,
  travelStyles: [],
  budgetLevel: null,
};

const travelStyleOptions = [
  'Beach & Coastal', 
  'Adventure & Trekking', 
  'Relaxation & Wellness', 
  'Luxury & Heritage',
  'Cultural & Historical',
  'Wildlife & Safari',
  'Mountain Retreats'
];

const budgetOptions = [
  { id: 'Budget', label: 'Budget', desc: 'Hostels, budget stays, and public transit' },
  { id: 'Mid-range', label: 'Mid-range', desc: 'Standard hotels, verified domestic flights' },
  { id: 'Luxury', label: 'Luxury', desc: '5-star resorts, flexible business fares' },
];

const supportedCurrencies = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
];

const supportedRegions = [
  { id: 'India', name: 'India (Domestic & South Asia Hub)' },
  { id: 'United States', name: 'United States (North America)' },
  { id: 'United Kingdom', name: 'United Kingdom (Europe Hub)' },
  { id: 'United Arab Emirates', name: 'United Arab Emirates (Middle East)' },
];

export default function Settings() {
  const { 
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
    t 
  } = useSettings();
  
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('appearance');
  const [preferences, setPreferences] = useState(preferenceDefaults);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [preferencesError, setPreferencesError] = useState('');
  const [savingField, setSavingField] = useState('');
  const [feedbackToast, setFeedbackToast] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const preferenceQueue = useRef(Promise.resolve());
  const preferenceVersions = useRef({});

  useEffect(() => {
    let active = true;
    setPreferencesLoading(true);
    setPreferencesError('');

    userService.getPreferences()
      .then((response) => {
        if (!active) return;
        const loaded = response.data?.preferences || {};
        setPreferences({
          ...preferenceDefaults,
          ...loaded,
          travelStyles: Array.isArray(loaded.travelStyles) ? loaded.travelStyles : [],
        });
      })
      .catch((error) => {
        if (active) setPreferencesError(error.response?.data?.message || 'Unable to load your preferences.');
      })
      .finally(() => {
        if (active) setPreferencesLoading(false);
      });

    return () => { active = false; };
  }, [user]);

  const showToast = (message) => {
    setFeedbackToast(message);
    setTimeout(() => setFeedbackToast(''), 3500);
  };

  const savePreference = (field, value) => {
    const version = (preferenceVersions.current[field] || 0) + 1;
    preferenceVersions.current[field] = version;
    setPreferences((current) => ({ ...current, [field]: value }));
    setPreferencesError('');
    setSavingField(field);

    const save = async () => {
      try {
        const response = await userService.updatePreferences({ [field]: value });
        if (preferenceVersions.current[field] === version) {
          const saved = response.data?.preferences || {};
          setPreferences((current) => ({ ...current, [field]: saved[field] }));
          setSavingField('');
          showToast('Preference saved.');
        }
      } catch (error) {
        if (preferenceVersions.current[field] === version) {
          setPreferencesError(error.response?.data?.message || 'Unable to save this preference.');
          setSavingField('');
        }
      }
    };

    const queued = preferenceQueue.current.then(save, save);
    preferenceQueue.current = queued.catch(() => {});
  };

  const toggleTravelStyle = (style) => {
    const next = preferences.travelStyles.includes(style)
      ? preferences.travelStyles.filter((item) => item !== style)
      : [...preferences.travelStyles, style];
    savePreference('travelStyles', next);
  };

  const copyUserId = () => {
    if (!user?.id) return;
    navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    showToast('User ID copied to clipboard');
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleSignOut = async () => {
    if (!window.confirm('Are you sure you want to sign out of SmartTrip?')) return;
    try {
      await logout();
      navigate('/dashboard');
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const handleClearLocalCache = () => {
    if (!window.confirm('Clear all temporary search drafts and client cached data? Your login session will be preserved.')) return;
    
    // Clear flight drafts and search caches from storage
    try {
      const keysToRemove = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && (key.startsWith('smarttrip_') || key.startsWith('draft_'))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => sessionStorage.removeItem(k));
      showToast('Temporary flight drafts and local cache cleared.');
    } catch (e) {
      console.warn('Clear cache failed:', e);
    }
  };

  const navItems = [
    { id: 'appearance', label: 'Appearance & Theme', icon: Palette },
    { id: 'language', label: 'Language & Region', icon: Globe },
    { id: 'currency', label: 'Currency', icon: DollarSign },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'privacy', label: 'Privacy & Security', icon: Shield },
    { id: 'account', label: 'Account', icon: User },
    { id: 'travel', label: 'Travel Preferences', icon: Map },
    { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
    { id: 'data', label: 'Data & Privacy', icon: Database },
    { id: 'about', label: 'About SmartTrip', icon: Info },
  ];

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Toast Notification */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 bg-slate-900 text-white rounded-xl shadow-xl flex items-center gap-3 text-sm font-semibold border border-slate-700 animate-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-primary tracking-tight">
          {t('settings.title') || 'Settings'}
        </h1>
        <p className="text-sm text-secondary mt-1">
          Configure platform preferences, display themes, and account security.
        </p>
      </div>

      {/* Main Settings Layout */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        
        {/* Left Side Navigation */}
        <div className="w-full lg:w-72 shrink-0">
          <div className="bg-surface border border-theme-border rounded-2xl p-2 shadow-xs space-y-1 overflow-x-auto lg:overflow-x-visible flex lg:flex-col no-scrollbar">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap lg:whitespace-normal shrink-0 ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'text-secondary hover:text-primary hover:bg-elevated'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-muted'}`} />
                    <span>{item.label}</span>
                  </div>
                  {isActive && (
                    <ChevronRight className="w-4 h-4 text-white hidden lg:block" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side Content Panel */}
        <div className="flex-1 w-full space-y-6">

          {/* 1. APPEARANCE & THEME */}
          {activeTab === 'appearance' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Palette className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Appearance & Theme</h3>
                  <p className="text-xs text-muted">Customize the visual theme of the SmartTrip interface.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                    Interface Theme
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { id: 'light', label: 'Light', icon: Sun, desc: 'Clean bright interface' },
                      { id: 'dark', label: 'Dark', icon: Moon, desc: 'High-contrast midnight theme' },
                      { id: 'system', label: 'System', icon: Monitor, desc: 'Matches device OS setting' },
                    ].map((opt) => {
                      const isSelected = theme === opt.id;
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setTheme(opt.id);
                            showToast(`Theme updated to ${opt.label}`);
                          }}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 shadow-xs ring-2 ring-brand-500/20'
                              : 'border-theme-border bg-page hover:bg-elevated'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Icon className={`w-5 h-5 ${isSelected ? 'text-brand-600' : 'text-muted'}`} />
                            {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                          </div>
                          <div className={`font-bold text-sm ${isSelected ? 'text-brand-700 dark:text-brand-300' : 'text-primary'}`}>
                            {opt.label}
                          </div>
                          <div className="text-xs text-muted mt-0.5">{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-page border border-theme-border text-xs text-secondary leading-relaxed">
                  <p className="font-semibold text-primary mb-1">Theme Persistence</p>
                  Your theme preference is automatically stored in client storage and applies immediately across all pages, modals, and flight search views.
                </div>
              </div>
            </Card>
          )}

          {/* 2. LANGUAGE & REGION */}
          {activeTab === 'language' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Language & Region</h3>
                  <p className="text-xs text-muted">Select supported language translations and regional market preferences.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                    Supported Languages
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { id: 'en', name: 'English', sub: 'Default / International' },
                      { id: 'hi', name: 'हिन्दी (Hindi)', sub: 'Indian Regional Translation' },
                    ].map((lang) => {
                      const isSelected = language === lang.id;
                      return (
                        <button
                          key={lang.id}
                          onClick={() => {
                            setLanguage(lang.id);
                            showToast(`Language set to ${lang.name}`);
                          }}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                              : 'border-theme-border bg-page hover:bg-elevated'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm text-primary">{lang.name}</span>
                            {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                          </div>
                          <span className="text-xs text-muted">{lang.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                    Regional Travel Market
                  </label>
                  <div className="space-y-2">
                    {supportedRegions.map((reg) => {
                      const isSelected = country === reg.id;
                      return (
                        <button
                          key={reg.id}
                          onClick={() => {
                            setCountry(reg.id);
                            showToast(`Region updated to ${reg.id}`);
                          }}
                          className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                            isSelected
                              ? 'border-brand-600 bg-brand-50/40 dark:bg-brand-950/30 font-bold'
                              : 'border-theme-border bg-page hover:bg-elevated'
                          }`}
                        >
                          <span className="text-sm text-primary">{reg.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-page border border-theme-border text-xs text-secondary leading-relaxed">
                  <p className="font-semibold text-primary mb-1">Academic Localization Transparency</p>
                  Interface translations apply to navigation menus, action buttons, and form labels. External flight itineraries, airline fare rules, and hotel room descriptions remain in their authoritative GDS source format.
                </div>
              </div>
            </Card>
          )}

          {/* 3. CURRENCY */}
          {activeTab === 'currency' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <DollarSign className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Display Currency</h3>
                  <p className="text-xs text-muted">Configure currency symbol and number formatting preferences.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {supportedCurrencies.map((c) => {
                    const isSelected = currency === c.code;
                    return (
                      <button
                        key={c.code}
                        onClick={() => {
                          setCurrency(c.code);
                          showToast(`Currency preference set to ${c.code}`);
                        }}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                            : 'border-theme-border bg-page hover:bg-elevated'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center font-bold text-sm text-primary border border-theme-border">
                            {c.symbol}
                          </span>
                          {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                        </div>
                        <div className="font-bold text-sm text-primary">{c.code}</div>
                        <div className="text-xs text-muted">{c.name}</div>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-page border border-theme-border text-xs text-secondary space-y-2 leading-relaxed">
                  <p className="font-semibold text-primary">Authoritative Currency Rule</p>
                  <p>
                    SmartTrip preserves the exact monetary integrity of flight and hotel offers. For bookings whose authoritative database currency is <strong>INR</strong>, amounts are rendered with standard Indian number formatting (e.g. <strong>₹18,126.00</strong>). Setting your currency changes default formatting without applying unverified exchange rates.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* 4. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-5 h-5 text-brand-600" />
                  <div>
                    <h3 className="font-bold text-primary text-base">Notification Alerts</h3>
                    <p className="text-xs text-muted">Manage in-app alert delivery preferences for your travel activity.</p>
                  </div>
                </div>
                {savingField && (
                  <span className="text-xs text-brand-600 font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                  </span>
                )}
              </div>

              <div className="p-6 space-y-4">
                {preferencesLoading ? (
                  <div className="py-12 flex items-center justify-center gap-2 text-sm text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                    <span>Loading saved notification preferences...</span>
                  </div>
                ) : (
                  <>
                    {[
                      {
                        key: 'bookingNotifications',
                        title: 'Booking Notifications',
                        desc: 'Alerts when reservations are initiated, confirmed, or cancelled.',
                      },
                      {
                        key: 'paymentNotifications',
                        title: 'Payment & Invoice Alerts',
                        desc: 'Receipts, refund status confirmations, and gateway notices.',
                      },
                      {
                        key: 'tripNotifications',
                        title: 'Trip & Itinerary Reminders',
                        desc: 'Upcoming flight departures and custom itinerary activity notices.',
                      },
                    ].map((item) => {
                      const isChecked = Boolean(preferences[item.key]);
                      return (
                        <label
                          key={item.key}
                          className="flex items-center justify-between p-4 rounded-xl border border-theme-border bg-page hover:bg-elevated cursor-pointer transition-all"
                        >
                          <div className="pr-4 space-y-0.5">
                            <span className="font-bold text-sm text-primary block">{item.title}</span>
                            <span className="text-xs text-muted">{item.desc}</span>
                          </div>
                          <div className="relative shrink-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => savePreference(item.key, e.target.checked)}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
                          </div>
                        </label>
                      );
                    })}

                    {preferencesError && (
                      <p className="text-xs text-red-600 font-semibold">{preferencesError}</p>
                    )}
                  </>
                )}
              </div>
            </Card>
          )}

          {/* 5. PRIVACY & SECURITY */}
          {activeTab === 'privacy' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Privacy & Security</h3>
                  <p className="text-xs text-muted">Verified account authentication and session status.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-theme-border bg-page">
                    <div>
                      <div className="font-bold text-sm text-primary">Session Security</div>
                      <div className="text-xs text-muted">Encrypted JSON Web Token (`smarttrip_token`) in HTTP-only cookie.</div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200">
                      <Lock className="w-3.5 h-3.5" /> Active
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-theme-border bg-page">
                    <div>
                      <div className="font-bold text-sm text-primary">Identity Verification</div>
                      <div className="text-xs text-muted">
                        {user?.googleId ? 'Google Identity Services (OAuth 2.0)' : 'Phone/Email One-Time Password'}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-primary">
                      {user?.isEmailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-theme-border bg-page">
                    <div>
                      <div className="font-bold text-sm text-primary">Password Protection</div>
                      <div className="text-xs text-muted">
                        {user?.passwordHash ? 'Secure bcrypt-hashed password enabled' : 'Passwordless OTP / OAuth login active'}
                      </div>
                    </div>
                    <span className="text-xs font-medium text-muted">
                      {user?.passwordHash ? 'Configured' : 'Passwordless'}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-theme-border flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h4 className="font-bold text-sm text-primary">Sign Out Current Session</h4>
                    <p className="text-xs text-muted">Terminates your active session and clears the security cookie.</p>
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            </Card>
          )}

          {/* 6. ACCOUNT */}
          {activeTab === 'account' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <User className="w-5 h-5 text-brand-600" />
                  <div>
                    <h3 className="font-bold text-primary text-base">Account Information</h3>
                    <p className="text-xs text-muted">Primary traveler record and role permissions.</p>
                  </div>
                </div>
                <Link
                  to="/profile"
                  className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
                >
                  <span>Edit in Profile</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="p-6 space-y-4">
                <div className="p-4 rounded-xl bg-page border border-theme-border flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block">Account ID (UUID)</span>
                    <span className="text-xs font-mono text-primary select-all">{user?.id}</span>
                  </div>
                  <button
                    onClick={copyUserId}
                    className="p-2 rounded-lg hover:bg-elevated text-secondary text-xs flex items-center gap-1.5 transition-colors border border-theme-border"
                    title="Copy User ID"
                  >
                    {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Full Name</span>
                    <span className="text-sm font-bold text-primary">{user?.name}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Email Address</span>
                    <span className="text-sm font-bold text-primary truncate block">{user?.email}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Phone Number</span>
                    <span className="text-sm font-bold text-primary">{user?.phone || 'Not provided'}</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Account Role</span>
                    <span className="text-sm font-bold text-primary capitalize">{user?.role}</span>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* 7. TRAVEL PREFERENCES */}
          {activeTab === 'travel' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Map className="w-5 h-5 text-brand-600" />
                  <div>
                    <h3 className="font-bold text-primary text-base">Travel Preferences</h3>
                    <p className="text-xs text-muted">Saved travel styles and budget criteria for trip recommendations.</p>
                  </div>
                </div>
                {savingField && (
                  <span className="text-xs text-brand-600 font-semibold flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                  </span>
                )}
              </div>

              <div className="p-6 space-y-6">
                {preferencesLoading ? (
                  <div className="py-12 flex items-center justify-center gap-2 text-sm text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                    <span>Loading travel preferences...</span>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                        Travel Styles (Select all that apply)
                      </label>
                      <div className="flex flex-wrap gap-2.5">
                        {travelStyleOptions.map((style) => {
                          const isSelected = preferences.travelStyles?.includes(style);
                          return (
                            <button
                              key={style}
                              type="button"
                              onClick={() => toggleTravelStyle(style)}
                              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                                isSelected
                                  ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                                  : 'bg-page text-secondary border-theme-border hover:bg-elevated'
                              }`}
                            >
                              {style}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                        Budget Level
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {budgetOptions.map((b) => {
                          const isSelected = preferences.budgetLevel === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => savePreference('budgetLevel', b.id)}
                              className={`p-4 rounded-xl border text-left transition-all ${
                                isSelected
                                  ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-2 ring-brand-500/20 shadow-xs'
                                  : 'border-theme-border bg-page hover:bg-elevated'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-sm text-primary">{b.label}</span>
                                {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                              </div>
                              <span className="text-xs text-muted leading-tight">{b.desc}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </Card>
          )}

          {/* 8. ACCESSIBILITY */}
          {activeTab === 'accessibility' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Accessibility className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Accessibility Options</h3>
                  <p className="text-xs text-muted">Motion and text display settings for comfortable browsing.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Reduced Motion */}
                <label className="flex items-center justify-between p-4 rounded-xl border border-theme-border bg-page hover:bg-elevated cursor-pointer transition-all">
                  <div className="pr-4 space-y-0.5">
                    <span className="font-bold text-sm text-primary block">Reduce Motion</span>
                    <span className="text-xs text-muted">Minimizes page animations and transitional effects.</span>
                  </div>
                  <div className="relative shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(reducedMotion)}
                      onChange={(e) => {
                        setReducedMotion(e.target.checked);
                        showToast(`Reduced motion ${e.target.checked ? 'enabled' : 'disabled'}`);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600" />
                  </div>
                </label>

                {/* Text Scale */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted block mb-3">
                    Reading Text Scale
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { id: 'normal', label: 'Default (100%)', desc: 'Standard application text scale' },
                      { id: 'large', label: 'Comfortable (+8%)', desc: 'Enlarged text size for easier reading' },
                    ].map((opt) => {
                      const isSelected = textScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setTextScale(opt.id);
                            showToast(`Text scale set to ${opt.label}`);
                          }}
                          className={`p-4 rounded-xl border text-left transition-all ${
                            isSelected
                              ? 'border-brand-600 bg-brand-50/50 dark:bg-brand-950/40 ring-2 ring-brand-500/20'
                              : 'border-theme-border bg-page hover:bg-elevated'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm text-primary">{opt.label}</span>
                            {isSelected && <Check className="w-4 h-4 text-brand-600" />}
                          </div>
                          <span className="text-xs text-muted">{opt.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* 9. DATA & PRIVACY */}
          {activeTab === 'data' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Database className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">Data & Privacy Governance</h3>
                  <p className="text-xs text-muted">Transparent overview of stored data and local browser storage controls.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="space-y-3">
                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <h4 className="font-bold text-sm text-primary mb-1">PostgreSQL Database Records</h4>
                    <p className="text-xs text-secondary leading-relaxed">
                      Confirmed flight bookings, passenger manifests, hotel reservations, and cancellation audit logs are stored securely in PostgreSQL using Prisma ORM with strict referential integrity.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <h4 className="font-bold text-sm text-primary mb-1">Client Session & Drafts</h4>
                    <p className="text-xs text-secondary leading-relaxed">
                      Flight booking drafts (`smarttrip_flight_draft_*`), traveler input fields, and theme tokens are cached in browser `sessionStorage` and `localStorage` to prevent input loss during navigation.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-theme-border flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <h4 className="font-bold text-sm text-primary">Clear Local Cache & Drafts</h4>
                    <p className="text-xs text-muted">Clears cached search parameters and in-progress passenger drafts.</p>
                  </div>
                  <button
                    onClick={handleClearLocalCache}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border border-theme-border bg-page hover:bg-elevated text-secondary transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-muted" />
                    <span>Clear Cache</span>
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  <p className="font-semibold mb-1">Account Deletion & Data Purge Policy</p>
                  To comply with civil aviation ticketing regulations, tax auditing, and airline partner reconciliation standards, financial transaction records must be retained. To request account deactivation or a personal data summary, contact <strong>support@smarttrip.com</strong>.
                </div>
              </div>
            </Card>
          )}

          {/* 10. ABOUT SMARTTRIP */}
          {activeTab === 'about' && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
              <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
                <Info className="w-5 h-5 text-brand-600" />
                <div>
                  <h3 className="font-bold text-primary text-base">About SmartTrip</h3>
                  <p className="text-xs text-muted">System architecture, version metadata, and capstone specifications.</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Application Version</span>
                    <span className="text-sm font-bold text-primary">v1.0.0 (Research Capstone)</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Build Framework</span>
                    <span className="text-sm font-bold text-primary">React 19 + Vite 8 + Tailwind CSS</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">API Backend</span>
                    <span className="text-sm font-bold text-primary">Node.js Express 5 REST Services</span>
                  </div>

                  <div className="p-4 rounded-xl bg-page border border-theme-border">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1">Persistence Engine</span>
                    <span className="text-sm font-bold text-primary">PostgreSQL (25 Prisma Models)</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-brand-50/60 dark:bg-brand-950/40 border border-brand-200/60 dark:border-brand-800/40 text-xs text-brand-900 dark:text-brand-200 leading-relaxed">
                  <p className="font-bold text-sm mb-1 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-brand-600 shrink-0" />
                    <span>SmartTrip Travel Ecosystem</span>
                  </p>
                  Engineered with live Travelport GDS trial air search, Booking.com hotel adapters, deterministic database fallback catalogs, ACID-compliant booking transactions, and MakeMyTrip-inspired authentication flows.
                </div>
              </div>
            </Card>
          )}

        </div>

      </div>

    </div>
  );
}
