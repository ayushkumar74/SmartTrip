import React, { useEffect, useState } from 'react';
import { Plane, Map, Heart, User, Bell, Briefcase, Menu, LogOut, ChevronDown, Globe2, X, Settings, Calendar, Hotel } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { notificationService } from '../../services/notification.service';
import BrandLogo from '../ui/BrandLogo';

export default function TopHeader({ isDashboard }) {
  const { user, logout, openAuthModal } = useAuth();
  
  const [isSticky, setIsSticky] = useState(false);

  useEffect(() => {
    if (!isDashboard) return undefined;
    const handleHeroSticky = (e) => setIsSticky(e.detail);
    window.addEventListener('hero-sticky', handleHeroSticky);
    return () => window.removeEventListener('hero-sticky', handleHeroSticky);
  }, [isDashboard]);

  const effectiveSticky = !isDashboard || isSticky;
  const isHeroNav = isDashboard && !effectiveSticky;
  const { t, language, setLanguage, currency, setCurrency, country, setCountry } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [localeOpen, setLocaleOpen] = useState(false);
  const [locLanguage, setLocLanguage] = useState(language);
  const [locCurrency, setLocCurrency] = useState(currency);
  const [locCountry, setLocCountry] = useState(country);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    notificationService.getUnreadCount()
      .then((response) => setUnreadCount(response.data?.data?.unreadCount || 0))
      .catch(() => setUnreadCount(0));
  }, [user, location.pathname]);

  const getActiveTab = () => {
    if (location.pathname.startsWith('/flights')) return 'flights';
    if (location.pathname.startsWith('/hotels')) return 'hotels';
    if (location.pathname.startsWith('/packages')) return 'packages';
    if (location.pathname.startsWith('/explore')) return 'explore';
    if (location.pathname.startsWith('/plan')) return 'plan';
    
    if (isDashboard) {
      const hash = location.hash.replace('#booking-', '');
      if (['flights', 'hotels', 'packages', 'explore', 'plan'].includes(hash)) {
        return hash;
      }
      return 'flights';
    }
    return '';
  };
  
  const activeTab = getActiveTab();

  const handleSelect = (item) => {
    navigate(`/dashboard#booking-${item.id}`);
    if (!isHeroNav) window.scrollTo({ top: 0, behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  const navItems = [
    { id: 'flights', label: t('nav.flights'), icon: Plane },
    { id: 'hotels', label: t('nav.hotels'), icon: Hotel },
    { id: 'packages', label: t('nav.packages'), icon: Globe2 },
    { id: 'explore', label: t('nav.explore'), icon: Map },
    { id: 'plan', label: t('nav.plan'), icon: Calendar },
  ];
  useEffect(() => {
    const handleClick = (e) => {
      if (!e.target.closest('.smarttrip-user-dropdown')) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        setLocaleOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const onLogout = async () => {
    try {
      await logout();
      navigate('/dashboard');
      setOpen(false);
    } catch {
      navigate('/dashboard');
    }
  };

  const HeaderContent = ({ isHero, onMenuToggle, isMenuOpen }) => (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-[64px] flex items-center justify-between">
      {/* Logo */}
      <div className="justify-self-start flex items-center shrink-0">
        <BrandLogo
          variant={isHero ? 'hero' : 'default'}
          to="/dashboard"
          onClick={() => {
            if (!isHero) window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </div>

      {/* Global Sticky Nav Items */}
      <div className={`hidden lg:flex flex-1 min-w-0 justify-center overflow-x-auto no-scrollbar mx-2 sm:mx-4 transition-opacity duration-200 ${!isHero ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'}`}>
        {!isHero && (
          <div className="flex gap-4 sm:gap-6">
            {navItems.map((item) => {
              const isItemActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  className={`relative py-5 text-[14px] font-bold tracking-wide transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    isItemActive ? 'text-accent' : 'text-secondary hover:text-accent'
                  }`}
                >
                  <item.icon strokeWidth={2.5} className={`w-4 h-4 ${isItemActive ? 'text-accent' : 'text-muted'}`} />
                  {item.label}
                  {isItemActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-accent rounded-t-full" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 justify-self-end shrink-0">
        {/* Wishlist link */}
        <Link
          to="/wishlists"
          className={`hidden lg:flex items-center gap-1.5 px-2 py-1.5 text-[14px] font-medium transition-colors ${
            isHero ? 'text-white/90 hover:text-white' : 'text-secondary hover:text-accent'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>{t('nav.wishlist')}</span>
        </Link>

        {/* My Trips link (desktop) */}
        <Link
          to="/my-trips"
          className={`hidden lg:flex items-center gap-1.5 px-2 py-1.5 text-[14px] font-medium transition-colors ${
            isHero ? 'text-white/90 hover:text-white' : 'text-secondary hover:text-accent'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>{t('nav.myTrips')}</span>
        </Link>

        {/* Notifications */}
        <Link
          to="/notifications"
          className={`relative p-1.5 rounded-full transition-colors mx-1 ${
            isHero ? 'text-white/90 hover:bg-white/10 hover:text-white' : 'text-secondary hover:bg-elevated hover:text-accent'
          }`}
          aria-label={t('nav.notifications')}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 border-2 border-surface" />
          )}
        </Link>

        <div className={`w-px h-5 mx-2 hidden md:block ${isHero ? 'bg-white/20' : 'bg-theme-border'}`} />

        {/* User dropdown */}
        {user ? (
          <div className="relative smarttrip-user-dropdown">
            <button
              onClick={() => setOpen(!open)}
              className={`flex items-center gap-2 pl-1.5 pr-2 py-1.5 rounded-full border transition-all ${
                isHero
                  ? 'border-transparent hover:bg-white/10'
                  : 'hover:bg-elevated border-transparent hover:border-theme-border'
              }`}
            >
              <div className={`h-6 w-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                isHero ? 'bg-white text-brand-700' : 'bg-brand-600 text-white'
              }`}>
                {user?.name?.charAt(0)?.toUpperCase() || <User className="h-3 w-3" />}
              </div>
              <span className={`hidden sm:block text-[14px] font-medium max-w-[100px] truncate ${
                isHero ? 'text-white/90' : 'text-primary'
              }`}>
                {user?.name?.split(' ')[0] || t('nav.account')}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''} ${
                isHero ? 'text-white/70' : 'text-muted'
              }`} />
            </button>

            {open && (
              <div className="absolute right-0 top-[calc(100%+8px)] w-60 bg-surface border border-theme-border shadow-xl rounded-xl py-1.5 z-50">
                {/* User info */}
                <div className="px-4 py-3 border-b border-theme-border">
                  <div className="font-semibold text-primary truncate text-sm">{user?.name}</div>
                  <div className="text-xs text-muted truncate">{user?.email}</div>
                </div>

                <div className="py-1 px-1.5">
                  <button onClick={() => { setOpen(false); navigate('/profile'); }} className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary hover:bg-elevated flex items-center gap-2.5 transition-colors">
                    <User className="w-4 h-4 text-muted" /> {t('nav.profile')}
                  </button>
                  <button onClick={() => { setOpen(false); navigate('/my-trips'); }} className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary hover:bg-elevated flex items-center gap-2.5 transition-colors">
                    <Briefcase className="w-4 h-4 text-muted" /> {t('nav.myTrips')}
                  </button>
                  <button onClick={() => { setOpen(false); navigate('/wishlist'); }} className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary hover:bg-elevated flex items-center gap-2.5 transition-colors">
                    <Heart className="w-4 h-4 text-muted" /> {t('nav.wishlist')}
                  </button>
                  <button onClick={() => { setOpen(false); navigate('/settings'); }} className="w-full text-left px-3 py-2 rounded-lg text-sm text-primary hover:bg-elevated flex items-center gap-2.5 transition-colors">
                    <Settings className="w-4 h-4 text-muted" /> {t('nav.settings')}
                  </button>
                  {user?.role === 'ADMIN' && (
                    <button onClick={() => { setOpen(false); navigate('/admin'); }} className="w-full text-left px-3 py-2 rounded-lg text-sm text-accent hover:bg-elevated flex items-center gap-2.5 transition-colors font-semibold">
                      <Globe2 className="w-4 h-4" /> {t('nav.adminPanel')}
                    </button>
                  )}
                </div>

                <div className="border-t border-theme-border py-1 px-1.5 mt-0.5">
                  <button onClick={onLogout} className="w-full text-left px-3 py-2 rounded-lg text-sm text-danger hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center gap-2.5 transition-colors font-medium">
                    <LogOut className="w-4 h-4" /> {t('nav.signOut')}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            id="header-sign-in-btn"
            onClick={() => openAuthModal({ reason: 'header' })}
            className="flex items-center gap-1.5 bg-brand-600 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-brand-700 transition-colors shadow-sm"
          >
            {t('nav.signIn')}
          </button>
        )}

        {/* Mobile menu button */}
        <button
          onClick={onMenuToggle}
          aria-label="Toggle navigation menu"
          className={`lg:hidden ml-1 p-2 rounded-md transition-colors ${
            isHero ? 'text-white hover:bg-white/10' : 'text-secondary hover:bg-elevated'
          }`}
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {isDashboard && (
        <header className="absolute top-0 left-0 right-0 w-full z-[100] bg-transparent transition-opacity duration-300">
          <HeaderContent isHero={true} onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} isMenuOpen={mobileMenuOpen} />
        </header>
      )}

      <header
        className="fixed top-0 left-0 right-0 w-full z-[100] bg-surface/95 backdrop-blur-md shadow-md border-b border-theme-border transition-colors"
        style={{
          transform: (!isDashboard || isSticky) ? 'translateY(0)' : 'translateY(-100%)',
          opacity: (!isDashboard || isSticky) ? 1 : 0,
          transition: 'transform 350ms cubic-bezier(0.22, 1, 0.36, 1), opacity 350ms',
          pointerEvents: (!isDashboard || isSticky) ? 'auto' : 'none'
        }}
      >
        <HeaderContent isHero={false} onMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)} isMenuOpen={mobileMenuOpen} />
      </header>

        {/* Mobile Nav Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed top-[64px] left-0 right-0 z-[99] border-t border-b border-theme-border bg-surface shadow-lg px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelect(item)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${
                  activeTab === item.id ? 'text-accent bg-elevated' : 'text-primary hover:bg-elevated'
                }`}
              >
                <item.icon className="w-4 h-4 text-muted" />
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-theme-border mt-2 space-y-1">
              <button onClick={() => { navigate('/my-trips'); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-elevated transition-colors">{t('nav.myTrips')}</button>
              <button onClick={() => { navigate('/wishlist'); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-elevated transition-colors">{t('nav.wishlist')}</button>
              <button onClick={() => { navigate('/settings'); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-elevated transition-colors">{t('nav.settings')}</button>
            </div>
          </div>
        )}

      {/* Locale Settings Modal */}
      {localeOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4" style={{ zIndex: 300 }}>
          <div className="w-full max-w-sm bg-surface border border-theme-border rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-theme-border">
              <h3 className="text-lg font-bold text-primary">{t('common.regionalSettings')}</h3>
              <button onClick={() => setLocaleOpen(false)} className="p-1.5 rounded-full hover:bg-elevated transition-colors">
                <X className="w-5 h-5 text-muted" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <label className="block">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1.5">{t('common.country')}</span>
                <select value={locCountry} onChange={(e) => setLocCountry(e.target.value)} className="w-full border border-theme-border rounded-xl px-4 py-2.5 bg-input text-primary text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none">
                  <option>India</option>
                  <option>United States</option>
                  <option>United Kingdom</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1.5">{t('settings.currency')}</span>
                <select value={locCurrency} onChange={(e) => setLocCurrency(e.target.value)} className="w-full border border-theme-border rounded-xl px-4 py-2.5 bg-input text-primary text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none">
                  <option value="INR">INR — Indian Rupee</option>
                  <option value="USD">USD — US Dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — British Pound</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider block mb-1.5">{t('settings.language')}</span>
                <select value={locLanguage} onChange={(e) => setLocLanguage(e.target.value)} className="w-full border border-theme-border rounded-xl px-4 py-2.5 bg-input text-primary text-sm focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none">
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </label>
            </div>
            <div className="px-6 py-4 border-t border-theme-border bg-elevated/60 flex justify-end gap-3">
              <button onClick={() => setLocaleOpen(false)} className="px-4 py-2 rounded-lg text-sm font-semibold text-secondary hover:bg-elevated transition-colors">{t('common.cancel')}</button>
              <button
                onClick={() => { setCountry(locCountry); setCurrency(locCurrency); setLanguage(locLanguage); setLocaleOpen(false); }}
                className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
