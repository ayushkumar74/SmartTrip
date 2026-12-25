import React from 'react';
import { Mail, Phone, ShieldCheck, Globe2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { t } = useSettings();

  const travelLinks = [
    { to: '/flights', label: t('nav.flights') },
    { to: '/hotels', label: t('nav.hotels') },
    { to: '/packages', label: t('nav.packages') },
    { to: '/explore', label: t('nav.explore') },
    { to: '/plan', label: t('nav.plan') },
  ];

  const companyLinks = [
    { to: '/about', label: t('footer.about') },
    { to: '/careers', label: t('footer.careers') },
    { to: '/press', label: t('footer.press') },
    { to: '/investor-relations', label: t('footer.investors') },
  ];

  const supportLinks = [
    { to: '/help-center', label: t('footer.helpCenter') },
    { to: '/manage-bookings', label: t('footer.manageBookings') },
    { to: '/cancellation-policy', label: t('footer.cancellations') },
    { to: '/my-trips', label: t('nav.myTrips') },
  ];

  return (
    <footer className="bg-surface border-t border-theme-border mt-auto transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-y-10 gap-x-8">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4 flex flex-col justify-between">
            <div>
              <BrandLogo
                size="md"
                to="/dashboard"
                subtitle="Intelligent Travel Platform"
                className="mb-4"
              />
              <p className="text-sm text-secondary leading-relaxed max-w-xs">
                {t('footer.tagline')}
              </p>

              {/* Social Links */}
              <div className="flex items-center gap-2.5 mt-5">
                <a
                  href="#social-x"
                  onClick={(e) => e.preventDefault()}
                  aria-label="SmartTrip on X"
                  className="w-9 h-9 rounded-xl bg-elevated border border-theme-border flex items-center justify-center text-secondary hover:text-accent hover:border-brand-500/40 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
                <a
                  href="#social-instagram"
                  onClick={(e) => e.preventDefault()}
                  aria-label="SmartTrip on Instagram"
                  className="w-9 h-9 rounded-xl bg-elevated border border-theme-border flex items-center justify-center text-secondary hover:text-accent hover:border-brand-500/40 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a
                  href="#social-linkedin"
                  onClick={(e) => e.preventDefault()}
                  aria-label="SmartTrip on LinkedIn"
                  className="w-9 h-9 rounded-xl bg-elevated border border-theme-border flex items-center justify-center text-secondary hover:text-accent hover:border-brand-500/40 transition-colors"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Travel Links */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-bold text-primary uppercase tracking-widest mb-4">
              {t('footer.travel')}
            </h4>
            <ul className="space-y-2.5">
              {travelLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-bold text-primary uppercase tracking-widest mb-4">
              {t('footer.company')}
            </h4>
            <ul className="space-y-2.5">
              {companyLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Links */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-bold text-primary uppercase tracking-widest mb-4">
              {t('footer.support')}
            </h4>
            <ul className="space-y-2.5">
              {supportLinks.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium inline-block"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Legal */}
          <div className="lg:col-span-2">
            <h4 className="text-[11px] font-bold text-primary uppercase tracking-widest mb-4">
              {t('footer.contact')}
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="tel:+911800SMART"
                  className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium"
                >
                  <Phone className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span>+91 1800-SMART</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@smarttrip.com"
                  className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-muted shrink-0" />
                  <span>support@smarttrip.com</span>
                </a>
              </li>
              <li className="pt-1">
                <Link
                  to="/privacy"
                  className="text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium inline-block"
                >
                  {t('footer.privacyPolicy')}
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="text-xs sm:text-[13px] text-secondary hover:text-accent transition-colors font-medium inline-block"
                >
                  {t('footer.termsOfService')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Platform Strip */}
        <div className="mt-10 pt-6 border-t border-theme-border flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <p className="text-xs text-muted font-medium">
            © {new Date().getFullYear()} SmartTrip. {t('footer.rights')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted font-medium">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-accent" />
              <span>Transparent Pricing &amp; Itinerary Records</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="w-3.5 h-3.5 text-accent" />
              <span>India &amp; Global Corridors</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
