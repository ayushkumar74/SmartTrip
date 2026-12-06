import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  Settings,
  Edit3,
  Check,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Plane,
  Heart,
  Sparkles,
  Users,
  CreditCard,
  Bell,
  Lock,
  Building2,
  Package,
  Compass,
  ArrowLeft,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { userService } from '../services/user.service';
import { Card } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import OtpInputBoxes from '../components/auth/OtpInputBoxes';
import { formatOtpErrorMessage } from '../utils/otpFeedback';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { t, formatMoney, language } = useSettings();

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('all');

  // Edit Personal Info modal state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', username: '', phone: '' });
  const [validationErrors, setValidationErrors] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Edit Email + OTP Verification modal state
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [emailStep, setEmailStep] = useState('input'); // 'input' | 'otp'
  const [newEmail, setNewEmail] = useState('');
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpVisualState, setOtpVisualState] = useState('idle');
  const [emailModalError, setEmailModalError] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailDemoOtp, setEmailDemoOtp] = useState(null);
  const [emailCountdown, setEmailCountdown] = useState(0);
  const countdownTimerRef = useRef(null);

  const [successMessage, setSuccessMessage] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      setOverviewLoading(true);
      const res = await userService.getProfileOverview();
      if (res?.data) {
        setOverview(res.data);
      }
    } catch {
      // Fall back to AuthContext user silently if overview fails transiently
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;
    userService.getProfileOverview()
      .then((res) => {
        if (active && res?.data) {
          setOverview(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setOverviewLoading(false);
      });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
  }, []);

  if (!user) return null;

  const displayUser = overview?.user || user;
  const preferences = overview?.preferences || {};
  const savedTravellers = overview?.savedTravellers || [];
  const recentBookings = overview?.recentBookings || [];
  const recentPayments = overview?.recentPayments || [];
  const recentNotifications = overview?.recentNotifications || [];
  const stats = overview?.stats || {};
  const completion = overview?.profileCompletion || { percentage: displayUser.isEmailVerified ? 60 : 40 };

  const startEmailCountdown = (secs = 60) => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    setEmailCountdown(secs);
    countdownTimerRef.current = setInterval(() => {
      setEmailCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const openEditModal = () => {
    setFormData({
      name: displayUser.name || '',
      username: displayUser.username || '',
      phone: displayUser.phone || '',
    });
    setValidationErrors({});
    setProfileError('');
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    if (isSavingProfile) return;
    setIsEditModalOpen(false);
    setProfileError('');
    setValidationErrors({});
  };

  const validateProfile = () => {
    const errors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (formData.username.trim()) {
      const cleaned = formData.username.trim().toLowerCase();
      if (!/^[a-z0-9_.-]{3,30}$/.test(cleaned)) {
        errors.username = 'Username must be 3-30 characters (letters, numbers, _, ., -).';
      }
    }
    if (formData.phone.trim()) {
      const cleaned = formData.phone.replace(/[\s()-]/g, '');
      const local = cleaned.startsWith('+91')
        ? cleaned.slice(3)
        : cleaned.startsWith('91') && cleaned.length === 12
          ? cleaned.slice(2)
          : cleaned;
      if (!/^[6-9]\d{9}$/.test(local) && !/^\+[1-9]\d{7,14}$/.test(cleaned)) {
        errors.phone = 'Please enter a valid mobile number.';
      }
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    if (!validateProfile()) return;

    setIsSavingProfile(true);
    try {
      await userService.updateProfile({
        name: formData.name.trim(),
        username: formData.username.trim() ? formData.username.trim().toLowerCase() : null,
        phone: formData.phone.trim() || null,
      });
      await Promise.all([refreshUser?.(), loadOverview()]);
      setSuccessMessage('Profile updated successfully.');
      setIsEditModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 4500);
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const openEmailModal = () => {
    setEmailStep('input');
    setNewEmail('');
    setOtpValues(['', '', '', '', '', '']);
    setOtpVisualState('idle');
    setEmailModalError('');
    setEmailDemoOtp(null);
    setEmailCountdown(0);
    setIsEmailModalOpen(true);
  };

  const closeEmailModal = () => {
    if (emailLoading) return;
    setIsEmailModalOpen(false);
    setEmailModalError('');
  };

  const handleRequestEmailOtp = async (e) => {
    if (e) e.preventDefault();
    setEmailModalError('');

    const normalized = newEmail.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized)) {
      setEmailModalError(t('auth.invalidEmail'));
      return;
    }
    if (normalized === (displayUser.email || '').toLowerCase()) {
      setEmailModalError('New email must be different from your current email address.');
      return;
    }

    setEmailLoading(true);
    try {
      const res = await userService.requestEmailChangeOtp(normalized);
      const data = res?.data || {};
      setNewEmail(normalized);
      setEmailDemoOtp(data.isDemo && data.testOtp ? String(data.testOtp) : null);
      setOtpValues(['', '', '', '', '', '']);
      setOtpVisualState('idle');
      setEmailStep('otp');
      startEmailCountdown(60);
    } catch (err) {
      setEmailModalError(err.response?.data?.message || 'Unable to send OTP to this email address.');
    } finally {
      setEmailLoading(false);
    }
  };

  const handleFillEmailDemoOtp = () => {
    if (!emailDemoOtp) return;
    const digits = emailDemoOtp.split('').slice(0, 6);
    while (digits.length < 6) digits.push('');
    setOtpValues(digits);
    setEmailModalError('');
    setOtpVisualState('typing');
  };

  const handleVerifyEmailOtp = async (e) => {
    if (e) e.preventDefault();
    const code = otpValues.join('');
    if (code.length !== 6) {
      setEmailModalError('Please enter the complete 6-digit verification code.');
      setOtpVisualState('error');
      return;
    }

    setEmailLoading(true);
    setEmailModalError('');
    setOtpVisualState('verifying');

    try {
      await userService.verifyEmailChangeOtp(newEmail, code);
      setOtpVisualState('success');
      await Promise.all([refreshUser?.(), loadOverview()]);
      setSuccessMessage(t('profile.emailModal.success'));
      setTimeout(() => {
        setIsEmailModalOpen(false);
        setEmailLoading(false);
      }, 450);
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (err) {
      setOtpVisualState('error');
      setEmailModalError(formatOtpErrorMessage(err.response?.data?.message || ''));
      setEmailLoading(false);
    }
  };

  const dateLocale = language === 'hi' ? 'hi-IN' : 'en-US';
  const memberSince = displayUser.createdAt
    ? new Date(displayUser.createdAt).toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' })
    : 'October 2026';

  const userInitials = (displayUser.name || 'User')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sectionTabs = [
    { id: 'all', label: 'All Overview' },
    { id: 'account', label: t('profile.personalInfo') },
    { id: 'travellers', label: t('profile.savedTravellers') },
    { id: 'activity', label: t('profile.bookingHistory') },
    { id: 'security', label: t('profile.securityPrivacy') },
  ];

  const showAccount = activeSection === 'all' || activeSection === 'account';
  const showTravellers = activeSection === 'all' || activeSection === 'travellers';
  const showActivity = activeSection === 'all' || activeSection === 'activity';
  const showSecurity = activeSection === 'all' || activeSection === 'security';

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Feedback Toast */}
      {successMessage && (
        <div
          role="status"
          className="p-4 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage('')}
            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 p-1 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Profile Overview Card */}
      <div className="relative rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#172554] to-[#1d4ed8] text-white overflow-hidden shadow-lg p-6 sm:p-8">
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Avatar */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0">
              <div className="w-full h-full rounded-full bg-gradient-to-tr from-brand-500 to-sky-400 p-1 shadow-md">
                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl tracking-tight select-none border-2 border-white/20">
                  {userInitials}
                </div>
              </div>
              {displayUser.isEmailVerified && (
                <div
                  title={t('profile.verified')}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white shadow-xs"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>

            {/* Identity & Completion */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {displayUser.name || 'SmartTrip Traveler'}
                </h1>
                {displayUser.username && (
                  <span className="text-xs font-mono text-sky-200/80 bg-white/10 px-2 py-0.5 rounded-md">
                    @{displayUser.username}
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase bg-brand-500/35 text-sky-100 border border-sky-400/35">
                  {displayUser.role === 'ADMIN' ? 'Administrator' : displayUser.isEmailVerified ? t('profile.verified') : t('profile.unverified')}
                </span>
              </div>

              <p className="text-sky-100/90 text-sm font-medium flex items-center gap-2 truncate">
                <Mail className="w-4 h-4 text-sky-300 shrink-0" />
                <span className="truncate">{displayUser.email}</span>
              </p>

              <div className="flex flex-wrap items-center gap-4 text-slate-300 text-xs pt-1">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-sky-300" />
                  {t('profile.joined', { date: memberSince })}
                </span>
                <span className="flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5 text-sky-300" />
                  {stats.totalBookings || 0} {t('nav.bookings')}
                </span>
              </div>

              {/* Profile Completion Bar */}
              <div className="pt-2 max-w-xs">
                <div className="flex items-center justify-between text-[11px] font-bold text-sky-200 mb-1">
                  <span>{t('profile.completion')}</span>
                  <span>{completion.percentage}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-400 transition-all duration-500"
                    style={{ width: `${completion.percentage}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2.5 shrink-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-white text-sm font-bold border border-white/20 shadow-xs transition-all cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-sky-300" />
                <span>{t('profile.editProfile')}</span>
              </button>
              <button
                type="button"
                onClick={openEmailModal}
                data-testid="edit-email-button"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-700 hover:bg-sky-50 text-sm font-bold shadow-xs transition-all cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>{t('profile.editEmail')}</span>
              </button>
            </div>
            <Link
              to="/settings"
              className="text-xs text-sky-200 hover:text-white flex items-center gap-1 font-medium transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{t('profile.accountSettings')} &rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Section Filter Bar */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {sectionTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSection(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-all cursor-pointer ${
              activeSection === tab.id
                ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                : 'bg-surface text-secondary border-theme-border hover:bg-elevated hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">

          {/* 1 & 2. Personal & Contact Information */}
          {showAccount && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
              <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-accent">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold text-primary text-base">{t('profile.personalInfo')}</h2>
                    <p className="text-xs text-muted">{t('profile.personalDesc')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openEditModal}
                  className="text-xs font-bold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{t('common.edit')}</span>
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">{t('profile.fullName')}</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">{displayUser.name || t('profile.notProvided')}</span>
                    <User className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">{t('profile.username')}</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">
                      {displayUser.username ? `@${displayUser.username}` : <span className="text-muted italic">{t('profile.notProvided')}</span>}
                    </span>
                    <Compass className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                {/* Verified Editable Email */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider">{t('profile.emailAddress')}</span>
                    <button
                      type="button"
                      onClick={openEmailModal}
                      className="text-[11px] font-bold text-accent hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> {t('profile.editEmail')}
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-primary truncate">{displayUser.email}</span>
                    {displayUser.isEmailVerified ? (
                      <Badge variant="green" className="text-[10px] shrink-0">{t('profile.verified')}</Badge>
                    ) : (
                      <Badge variant="yellow" className="text-[10px] shrink-0">{t('profile.unverified')}</Badge>
                    )}
                  </div>
                </div>

                {/* Phone Number */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">{t('profile.phoneNumber')}</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-primary">
                      {displayUser.phone || <span className="text-muted italic">{t('profile.notProvided')}</span>}
                    </span>
                    <Phone className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                {/* Account Role */}
                <div className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">{t('profile.accountRole')}</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">
                      {displayUser.role === 'ADMIN' ? 'System Administrator' : 'SmartTrip Traveler'}
                    </span>
                    <Badge variant={displayUser.role === 'ADMIN' ? 'blue' : 'gray'} className="text-[10px]">
                      {displayUser.role}
                    </Badge>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* 5 & 6. Saved Travellers + Travel Preferences */}
          {showTravellers && (
            <div className="space-y-6">
              <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
                <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-bold text-primary text-base">{t('profile.savedTravellers')}</h2>
                      <p className="text-xs text-muted">{t('profile.savedTravellersDesc')}</p>
                    </div>
                  </div>
                  <Badge variant="blue">{savedTravellers.length}</Badge>
                </div>

                <div className="p-6">
                  {overviewLoading ? (
                    <div className="flex items-center justify-center py-6 gap-2 text-sm text-secondary">
                      <Loader2 className="w-4 h-4 animate-spin text-accent" />
                      <span>{t('common.loading')}</span>
                    </div>
                  ) : savedTravellers.length === 0 ? (
                    <p className="text-sm text-secondary">{t('profile.noSavedTravellers')}</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {savedTravellers.map((trv, idx) => (
                        <div key={trv.id || idx} className="p-3.5 rounded-xl bg-page border border-theme-border flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-primary truncate">
                              {[trv.title, trv.firstName, trv.lastName].filter(Boolean).join(' ')}
                            </div>
                            <div className="text-xs text-muted mt-0.5">
                              {trv.gender || 'Traveler'}{trv.nationality ? ` · ${trv.nationality}` : ''}
                            </div>
                          </div>
                          {trv.dateOfBirth && (
                            <span className="text-[11px] font-mono text-secondary shrink-0">
                              {new Date(trv.dateOfBirth).toLocaleDateString('en-GB')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
                <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h2 className="font-bold text-primary text-base">{t('profile.travelPrefsSummary')}</h2>
                  </div>
                  <Link to="/settings" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
                    {t('common.edit')} <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="p-6 space-y-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-2">
                      {t('dashboard.plan.style')}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(preferences.travelStyles) && preferences.travelStyles.length > 0 ? (
                        preferences.travelStyles.map((style) => (
                          <span key={style} className="px-3 py-1 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-950/50 text-accent border border-brand-200 dark:border-brand-800/50">
                            {style}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted italic">{t('profile.notProvided')}</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-muted block mb-1">
                      {t('dashboard.plan.budget')}
                    </span>
                    <span className="text-sm font-bold text-primary">
                      {preferences.budgetLevel || t('profile.notProvided')}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* 7 & 8. Booking History & Payment History */}
          {showActivity && (
            <div className="space-y-6">
              <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
                <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-accent">
                      <Plane className="w-4 h-4" />
                    </div>
                    <h2 className="font-bold text-primary text-base">{t('profile.bookingHistory')}</h2>
                  </div>
                  <Link to="/my-trips" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
                    {t('common.viewAll')} <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="p-6">
                  {recentBookings.length === 0 ? (
                    <p className="text-sm text-secondary">{t('myTrips.none')}</p>
                  ) : (
                    <div className="divide-y divide-theme-border">
                      {recentBookings.slice(0, 5).map((b) => (
                        <Link
                          key={b.id}
                          to={`/my-trips/${b.id}`}
                          className="py-3 flex items-center justify-between gap-3 hover:bg-elevated/50 px-2 -mx-2 rounded-xl transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-elevated flex items-center justify-center shrink-0">
                              {b.type === 'HOTEL' ? (
                                <Building2 className="w-4 h-4 text-indigo-500" />
                              ) : b.type === 'PACKAGE' ? (
                                <Package className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <Plane className="w-4 h-4 text-accent" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-primary truncate">
                                {b.flightBooking
                                  ? `${b.flightBooking.departureLocation} → ${b.flightBooking.arrivalLocation} (${b.flightBooking.flightNumber})`
                                  : b.hotelBooking?.hotelName || b.packageBooking?.packageName || b.bookingReference}
                              </div>
                              <div className="text-xs text-muted flex items-center gap-2">
                                <span className="font-mono">#{b.bookingReference}</span>
                                <span>·</span>
                                <span>{new Date(b.createdAt).toLocaleDateString('en-GB')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-black text-primary">{formatMoney(b.totalAmount, b.currency)}</div>
                            <Badge variant={b.status === 'CONFIRMED' ? 'green' : b.status === 'CANCELLED' ? 'red' : 'yellow'} className="text-[10px]">
                              {b.status}
                            </Badge>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </Card>

              <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
                <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <h2 className="font-bold text-primary text-base">{t('profile.paymentHistory')}</h2>
                  </div>
                  <Link to="/bookings" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
                    {t('nav.bookings')} <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="p-6">
                  {recentPayments.length === 0 ? (
                    <p className="text-sm text-secondary">{t('common.none')}</p>
                  ) : (
                    <div className="divide-y divide-theme-border">
                      {recentPayments.slice(0, 5).map((pay) => (
                        <div key={pay.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-primary truncate">
                              #{pay.bookingReference} · {pay.bookingType}
                            </div>
                            <div className="text-xs text-muted flex items-center gap-2">
                              <span>{pay.paymentProvider === 'SIMULATED_DEMO' ? 'Simulated Demo' : (pay.paymentProvider || 'Gateway')}</span>
                              <span>·</span>
                              <span>{new Date(pay.createdAt).toLocaleDateString('en-GB')}</span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-black text-primary">{formatMoney(pay.amount, pay.currency)}</div>
                            <Badge variant={pay.status === 'COMPLETED' ? 'green' : pay.status === 'REFUNDED' ? 'blue' : pay.status === 'FAILED' ? 'red' : 'yellow'} className="text-[10px]">
                              {pay.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </div>
          )}

        </div>

        {/* Right Column (Security, Verification, Connected Accounts, Notifications & Quick Hub) */}
        <div className="space-y-6">

          {/* 3, 4, 10 & 11. Verification, Security & Connected Accounts */}
          {(showAccount || showSecurity) && (
            <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
              <div className="px-6 py-5 border-b border-theme-border bg-elevated/50 flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-primary text-base">{t('profile.securityPrivacy')}</h2>
                  <p className="text-xs text-muted">{t('profile.connectedAccounts')}</p>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-3.5 border-b border-theme-border">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-muted" />
                    <span className="text-sm font-semibold text-primary">{t('profile.emailStatus')}</span>
                  </div>
                  {displayUser.isEmailVerified ? (
                    <Badge variant="green">{t('profile.verified')}</Badge>
                  ) : (
                    <Badge variant="yellow">{t('profile.unverified')}</Badge>
                  )}
                </div>

                <div className="flex items-center justify-between pb-3.5 border-b border-theme-border">
                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-muted" />
                    <span className="text-sm font-semibold text-primary">{t('profile.phoneStatus')}</span>
                  </div>
                  {displayUser.isPhoneVerified ? (
                    <Badge variant="green">{t('profile.verified')}</Badge>
                  ) : (
                    <Badge variant="gray">{t('profile.unverified')}</Badge>
                  )}
                </div>

                <div className="flex items-center justify-between pb-3.5 border-b border-theme-border">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-muted" />
                    <span className="text-sm font-semibold text-primary">Session &amp; OTP Protection</span>
                  </div>
                  <Badge variant="blue">HTTP-Only JWT</Badge>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.54 6.16-4.54z" />
                    </svg>
                    <span className="text-sm font-semibold text-primary">{t('profile.googleAuth')}</span>
                  </div>
                  {displayUser.googleId ? (
                    <Badge variant="blue">{t('profile.connected')}</Badge>
                  ) : (
                    <span className="text-xs text-muted font-medium">{t('profile.notConnected')}</span>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* 9. Notifications Summary */}
          <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface" noPadding>
            <div className="px-6 py-5 border-b border-theme-border bg-elevated/50 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-accent" />
                <h2 className="font-bold text-primary text-base">{t('profile.notificationsSummary')}</h2>
              </div>
              <Link to="/notifications" className="text-xs font-bold text-accent hover:underline flex items-center gap-1">
                {t('common.viewAll')} <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="p-5 space-y-3">
              {recentNotifications.length === 0 ? (
                <p className="text-xs text-secondary">{t('notifications.empty')}</p>
              ) : (
                recentNotifications.slice(0, 3).map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-page border border-theme-border text-xs">
                    <div className="font-bold text-primary flex items-center justify-between gap-2">
                      <span className="truncate">{n.title}</span>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0" />}
                    </div>
                    <p className="text-secondary mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </Card>

          {/* Quick Links */}
          <div className="grid grid-cols-1 gap-3">
            <Link
              to="/wishlist"
              className="p-4 rounded-2xl border border-theme-border bg-surface hover:border-brand-500 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-primary">{t('nav.wishlist')}</div>
                  <div className="text-xs text-muted">{t('profile.preferences')}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent" />
            </Link>

            <Link
              to="/settings"
              className="p-4 rounded-2xl border border-theme-border bg-surface hover:border-brand-500 transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-accent flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-primary">{t('profile.accountSettings')}</div>
                  <div className="text-xs text-muted">{t('settings.theme')} &amp; {t('settings.language')}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted group-hover:text-accent" />
            </Link>
          </div>
        </div>
      </div>

      {/* Edit Personal Details Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[310] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs">
          <div
            className="bg-surface border border-theme-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-elevated/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-accent">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-primary text-lg">{t('profile.editProfile')}</h3>
                  <p className="text-xs text-muted">{t('profile.personalDesc')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                disabled={isSavingProfile}
                className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-elevated transition-colors"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="p-6 space-y-4">
                {profileError && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-primary block">{t('profile.fullName')} *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, name: e.target.value }));
                      if (validationErrors.name) setValidationErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    className="w-full px-4 py-2.5 rounded-xl border border-theme-border text-sm bg-input text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  {validationErrors.name && <p className="text-xs text-danger font-medium">{validationErrors.name}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-primary block">{t('profile.username')}</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, username: e.target.value }));
                      if (validationErrors.username) setValidationErrors((prev) => ({ ...prev, username: '' }));
                    }}
                    placeholder="demo_traveler"
                    className="w-full px-4 py-2.5 rounded-xl border border-theme-border text-sm bg-input text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  {validationErrors.username && <p className="text-xs text-danger font-medium">{validationErrors.username}</p>}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-primary block">{t('profile.phoneNumber')}</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, phone: e.target.value }));
                      if (validationErrors.phone) setValidationErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                    placeholder="+919876543210"
                    className="w-full px-4 py-2.5 rounded-xl border border-theme-border text-sm bg-input text-primary focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                  {validationErrors.phone && <p className="text-xs text-danger font-medium">{validationErrors.phone}</p>}
                </div>

                <div className="p-3 rounded-xl bg-elevated border border-theme-border flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-primary block">{t('profile.emailAddress')}</span>
                    <span className="text-secondary truncate block">{displayUser.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditModalOpen(false);
                      openEmailModal();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-brand-600 text-white font-bold shrink-0 cursor-pointer hover:bg-brand-700"
                  >
                    {t('profile.editEmail')}
                  </button>
                </div>
              </div>

              <div className="px-6 py-4 bg-elevated/50 border-t border-theme-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSavingProfile}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-secondary hover:bg-elevated transition-colors cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs transition-all disabled:opacity-70 cursor-pointer"
                >
                  {isSavingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{isSavingProfile ? t('common.saving') : t('common.save')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Secure Email Editing + OTP Verification Modal */}
      {isEmailModalOpen && (
        <div
          className="fixed inset-0 z-[320] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="smarttrip-email-modal-title"
        >
          <div className="bg-surface border border-theme-border w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-theme-border bg-elevated/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-accent">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="smarttrip-email-modal-title" className="font-bold text-primary text-base">
                    {t('profile.emailModal.title')}
                  </h3>
                  <p className="text-xs text-muted">{t('profile.emailModal.subtitle')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeEmailModal}
                disabled={emailLoading}
                className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-elevated cursor-pointer"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {emailModalError && emailStep !== 'otp' && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 text-xs font-semibold flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{emailModalError}</span>
                </div>
              )}

              {emailStep === 'input' && (
                <form onSubmit={handleRequestEmailOtp} className="space-y-4">
                  <div className="p-3 rounded-xl bg-page border border-theme-border text-xs">
                    <span className="font-bold text-muted uppercase tracking-wider block mb-0.5">
                      {t('profile.emailModal.currentEmail')}
                    </span>
                    <span className="font-semibold text-primary">{displayUser.email}</span>
                  </div>

                  <div>
                    <label htmlFor="newEmailInput" className="block text-xs font-bold text-primary mb-1.5">
                      {t('profile.emailModal.newEmailLabel')}
                    </label>
                    <input
                      id="newEmailInput"
                      type="email"
                      value={newEmail}
                      onChange={(e) => {
                        setNewEmail(e.target.value);
                        setEmailModalError('');
                      }}
                      placeholder={t('profile.emailModal.newEmailPlaceholder')}
                      required
                      autoFocus
                      className="w-full px-4 py-2.5 rounded-xl border border-theme-border bg-input text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-800/40 text-xs text-secondary flex items-start gap-2">
                    <Lock className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
                    <span>{t('profile.emailModal.securityNote')}</span>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={closeEmailModal}
                      disabled={emailLoading}
                      className="px-4 py-2 rounded-xl text-sm font-semibold text-secondary hover:bg-elevated cursor-pointer"
                    >
                      {t('common.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={emailLoading}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
                    >
                      {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>{t('profile.emailModal.sendOtp')}</span>
                    </button>
                  </div>
                </form>
              )}

              {emailStep === 'otp' && (
                <form onSubmit={handleVerifyEmailOtp} className="space-y-4">
                  <p className="text-xs text-secondary text-center">
                    {t('profile.emailModal.enterOtp', { email: newEmail })}
                  </p>

                  {emailDemoOtp && (
                    <div className="flex items-center justify-between rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                      <span className="font-medium">
                        Demo OTP: <strong className="font-mono tracking-widest">{emailDemoOtp}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleFillEmailDemoOtp}
                        className="rounded-lg bg-amber-200/70 dark:bg-amber-800/60 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer"
                      >
                        {t('auth.autoFillOtp', { otp: emailDemoOtp })}
                      </button>
                    </div>
                  )}

                  <OtpInputBoxes
                    otpValues={otpValues}
                    setOtpValues={setOtpValues}
                    demoOtp={emailDemoOtp}
                    otpVisualState={otpVisualState}
                    setOtpVisualState={setOtpVisualState}
                    onErrorClear={() => setEmailModalError('')}
                    errorMessage={emailModalError}
                    disabled={emailLoading}
                    autoFocus={true}
                  />

                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailStep('input');
                        setEmailModalError('');
                      }}
                      className="inline-flex items-center gap-1 text-secondary hover:text-primary cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> {t('common.back')}
                    </button>

                    {emailCountdown > 0 ? (
                      <span className="text-muted flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {t('auth.resendIn', { seconds: emailCountdown })}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestEmailOtp}
                        disabled={emailLoading}
                        className="font-bold text-accent hover:underline cursor-pointer"
                      >
                        {t('auth.resendOtp')}
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={emailLoading || otpValues.join('').length !== 6}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs disabled:opacity-60 cursor-pointer"
                  >
                    {emailLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t('profile.emailModal.verifySave')}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
