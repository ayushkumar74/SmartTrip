import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { userService } from '../services/user.service';
import { Card } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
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
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  Plane, 
  Heart, 
  Sparkles,
  MapPin,
  ExternalLink
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const { t } = useSettings();
  const navigate = useNavigate();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [validationErrors, setValidationErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  if (!user) return null;

  const openEditModal = () => {
    setFormData({ 
      name: user.name || '', 
      phone: user.phone || '' 
    });
    setValidationErrors({});
    setError('');
    setIsModalOpen(true);
  };

  const closeEditModal = () => {
    if (isSaving) return;
    setIsModalOpen(false);
    setError('');
    setValidationErrors({});
  };

  const validate = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = 'Full name is required.';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (formData.phone) {
      const cleaned = formData.phone.replace(/[\s()-]/g, '');
      const local = cleaned.startsWith('+91') 
        ? cleaned.slice(3) 
        : cleaned.startsWith('91') && cleaned.length === 12 
          ? cleaned.slice(2) 
          : cleaned;
      if (!/^[6-9]\d{9}$/.test(local)) {
        errors.phone = 'Please enter a valid 10-digit mobile number.';
      }
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!validate()) return;

    setIsSaving(true);
    try {
      await userService.updateProfile({
        name: formData.name.trim(),
        phone: formData.phone.trim() || null
      });

      if (refreshUser) {
        await refreshUser();
      }

      setSuccessMessage('Profile updated successfully.');
      setIsModalOpen(false);
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const memberSince = user.createdAt 
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : 'October 2026';

  const userInitials = (user.name || 'User')
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      
      {/* Toast Feedback */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl flex items-center justify-between shadow-xs transition-all">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button 
            onClick={() => setSuccessMessage('')}
            className="text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-200 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hero Profile Overview Card */}
      <div className="relative rounded-2xl bg-gradient-to-r from-slate-900 via-brand-950 to-blue-900 text-white overflow-hidden shadow-lg p-6 sm:p-8">
        {/* Subtle geometric travel backdrop */}
        <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px]" />
        
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {/* Avatar with gradient ring */}
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-brand-600 to-sky-400 p-1 shadow-md">
                <div className="w-full h-full rounded-full bg-slate-900 flex items-center justify-center text-white font-extrabold text-2xl sm:text-3xl tracking-tight select-none border-2 border-white/20">
                  {userInitials}
                </div>
              </div>
              {user.isEmailVerified && (
                <div 
                  title="Verified Account"
                  className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-white shadow-xs"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>

            {/* User Title & Metadata */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {user.name || 'SmartTrip Traveler'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide uppercase bg-brand-500/30 text-sky-200 border border-sky-400/30">
                  {user.role === 'ADMIN' ? 'Administrator' : 'Verified Traveler'}
                </span>
              </div>
              <p className="text-sky-200/80 text-sm font-medium flex items-center gap-2">
                <Mail className="w-4 h-4 text-sky-300 shrink-0" />
                <span>{user.email}</span>
              </p>
              <p className="text-slate-400 text-xs flex items-center gap-2 pt-0.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Member since {memberSince}</span>
              </p>
            </div>
          </div>

          {/* Quick CTA button */}
          <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
            <button
              onClick={openEditModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white text-sm font-bold border border-white/20 shadow-xs transition-all duration-200 hover:scale-102"
            >
              <Edit3 className="w-4 h-4 text-sky-300" />
              <span>Edit Profile</span>
            </button>
            <Link
              to="/settings"
              className="text-xs text-sky-300 hover:text-white flex items-center gap-1 font-medium transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Account Settings &rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Grid: Details, Verification, and Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column (2 Cols): Personal Information & Travel Activity */}
        <div className="lg:col-span-2 space-y-6">

          {/* Personal Information Card */}
          <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
            <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-page/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-base">Personal Information</h3>
                  <p className="text-xs text-muted">Primary account details and verified contact info.</p>
                </div>
              </div>
              <button
                onClick={openEditModal}
                className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 flex items-center gap-1 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                
                {/* Full Name */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">Full Name</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">{user.name || 'Not provided'}</span>
                    <User className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                {/* Email Address (Immutable) */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted uppercase tracking-wider">Email Address</span>
                    <span className="text-[10px] text-muted flex items-center gap-1 font-medium">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-page/80 border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-medium text-secondary truncate mr-2">{user.email}</span>
                    <Mail className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                {/* Mobile Number */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">Phone Number</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary">
                      {user.phone ? user.phone : <span className="text-muted italic">Not provided</span>}
                    </span>
                    <Phone className="w-4 h-4 text-muted shrink-0" />
                  </div>
                </div>

                {/* Account Role */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-muted uppercase tracking-wider">Account Role</span>
                  <div className="p-3 rounded-xl bg-page border border-theme-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-primary capitalize">
                      {user.role === 'ADMIN' ? 'System Administrator' : 'Standard User'}
                    </span>
                    <Badge variant={user.role === 'ADMIN' ? 'blue' : 'gray'} className="text-[10px]">
                      {user.role}
                    </Badge>
                  </div>
                </div>

              </div>
            </div>
          </Card>

          {/* Quick Hub Navigation Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            <Link
              to="/my-trips"
              className="p-5 rounded-2xl bg-surface border border-theme-border hover:border-brand-500/50 hover:shadow-md transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-brand-600 dark:text-blue-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Plane className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-primary group-hover:text-brand-600 transition-colors">
                My Bookings
              </h4>
              <p className="text-xs text-muted mt-1">
                View confirmed flights, hotels, and printable e-tickets.
              </p>
            </Link>

            <Link
              to="/plan"
              className="p-5 rounded-2xl bg-surface border border-theme-border hover:border-brand-500/50 hover:shadow-md transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Sparkles className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-primary group-hover:text-purple-600 transition-colors">
                Trip Planner
              </h4>
              <p className="text-xs text-muted mt-1">
                Build day-by-day itineraries and attraction schedules.
              </p>
            </Link>

            <Link
              to="/wishlist"
              className="p-5 rounded-2xl bg-surface border border-theme-border hover:border-brand-500/50 hover:shadow-md transition-all group"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Heart className="w-5 h-5" />
              </div>
              <h4 className="font-bold text-sm text-primary group-hover:text-rose-600 transition-colors">
                Saved Wishlist
              </h4>
              <p className="text-xs text-muted mt-1">
                Access bookmarked destinations, hotels, and vacation packages.
              </p>
            </Link>

          </div>

        </div>

        {/* Right Column (1 Col): Account Verification & Settings Access */}
        <div className="space-y-6">

          {/* Verification Status Card */}
          <Card className="rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface">
            <div className="px-6 py-5 border-b border-theme-border bg-page/50 flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Account Verification</h3>
                <p className="text-xs text-muted">Authentication and identity security states.</p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              
              {/* Email Status */}
              <div className="flex items-center justify-between pb-3.5 border-b border-theme-border">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-muted" />
                  <span className="text-sm font-semibold text-primary">Email Verification</span>
                </div>
                {user.isEmailVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                    <AlertCircle className="w-3.5 h-3.5" /> Unverified
                  </span>
                )}
              </div>

              {/* Phone Status */}
              <div className="flex items-center justify-between pb-3.5 border-b border-theme-border">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-muted" />
                  <span className="text-sm font-semibold text-primary">Phone Verification</span>
                </div>
                {user.isPhoneVerified ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                    Unverified
                  </span>
                )}
              </div>

              {/* Google OAuth Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span className="text-sm font-semibold text-primary">Google Account</span>
                </div>
                {user.googleId ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
                    Connected
                  </span>
                ) : (
                  <span className="text-xs text-muted font-medium">Not Connected</span>
                )}
              </div>

            </div>
          </Card>

          {/* Preferences & Settings Link Card */}
          <Link
            to="/settings"
            className="block rounded-2xl border border-theme-border shadow-xs overflow-hidden bg-surface hover:border-brand-500 hover:shadow-md transition-all group"
          >
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Settings className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-base group-hover:text-brand-600 transition-colors">
                    Preferences & Settings
                  </h4>
                  <p className="text-xs text-muted mt-0.5">
                    Theme, currency, language, and notification controls.
                  </p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
            </div>
          </Link>

        </div>

      </div>

      {/* Edit Profile Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            className="bg-surface border border-theme-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden transform animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-theme-border flex items-center justify-between bg-page/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-brand-50 dark:bg-brand-950/50 text-brand-600 dark:text-brand-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white text-lg">Edit Profile</h3>
                  <p className="text-xs text-muted">Update your traveler details.</p>
                </div>
              </div>
              <button
                onClick={closeEditModal}
                disabled={isSaving}
                className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-elevated transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave}>
              <div className="p-6 space-y-5">

                {error && (
                  <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Name Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-primary flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-brand-600" />
                    <span>Full Name <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, name: e.target.value }));
                      if (validationErrors.name) setValidationErrors(prev => ({ ...prev, name: '' }));
                    }}
                    placeholder="Enter your full name"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-page text-primary focus:outline-none focus:ring-2 transition-all ${
                      validationErrors.name 
                        ? 'border-red-500 focus:ring-red-200' 
                        : 'border-theme-border focus:ring-brand-500/20 focus:border-brand-500'
                    }`}
                  />
                  {validationErrors.name && (
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium">{validationErrors.name}</p>
                  )}
                </div>

                {/* Phone Field */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-primary flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-brand-600" />
                    <span>Mobile Number</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, phone: e.target.value }));
                      if (validationErrors.phone) setValidationErrors(prev => ({ ...prev, phone: '' }));
                    }}
                    placeholder="e.g. 9876543210"
                    className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-page text-primary focus:outline-none focus:ring-2 transition-all ${
                      validationErrors.phone 
                        ? 'border-red-500 focus:ring-red-200' 
                        : 'border-theme-border focus:ring-brand-500/20 focus:border-brand-500'
                    }`}
                  />
                  {validationErrors.phone ? (
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium">{validationErrors.phone}</p>
                  ) : (
                    <p className="text-[11px] text-muted">Used for flight PNR notifications and booking updates.</p>
                  )}
                </div>

                {/* Email (Immutable Display) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" /> Email Address
                    </span>
                    <span className="flex items-center gap-1 text-[11px] font-normal text-muted">
                      <Lock className="w-3 h-3" /> Immutable
                    </span>
                  </label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-theme-border text-sm bg-page/60 text-secondary cursor-not-allowed select-none opacity-80"
                  />
                  <p className="text-[11px] text-muted">Email is linked to your security credentials and cannot be modified.</p>
                </div>

              </div>

              {/* Modal Actions */}
              <div className="px-6 py-4 bg-page/50 border-t border-theme-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-secondary hover:bg-elevated hover:text-primary transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-xs hover:shadow-md transition-all disabled:opacity-70"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Save Profile</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
