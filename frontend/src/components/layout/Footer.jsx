import React from 'react';
import { Mail, Phone, Share2, Camera, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';
import { useSettings } from '../../context/SettingsContext';

export default function Footer() {
  const { t } = useSettings();

  return (
    <footer className="bg-surface border-t border-theme-border mt-auto transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <BrandLogo size="sm" to="/dashboard" className="mb-3" />
            <p className="text-xs text-secondary leading-relaxed max-w-[190px]">
              {t('footer.tagline')}
            </p>
            <div className="flex gap-3 mt-4">
              <a href="#" className="text-muted hover:text-accent transition-colors" aria-label="Twitter">
                <Share2 className="w-4 h-4" />
              </a>
              <a href="#" className="text-muted hover:text-accent transition-colors" aria-label="Instagram">
                <Camera className="w-4 h-4" />
              </a>
              <a href="#" className="text-muted hover:text-accent transition-colors" aria-label="LinkedIn">
                <Link2 className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Travel */}
          <div>
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t('footer.travel')}</h4>
            <ul className="space-y-2">
              {[
                { to: '/flights', label: t('nav.flights') },
                { to: '/hotels', label: t('nav.hotels') },
                { to: '/packages', label: t('nav.packages') },
                { to: '/explore', label: t('nav.explore') },
                { to: '/plan', label: t('nav.plan') },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-xs text-secondary hover:text-accent transition-colors font-medium">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t('footer.company')}</h4>
            <ul className="space-y-2">
              {[
                { to: '/about', label: t('footer.about') },
                { to: '/careers', label: t('footer.careers') },
                { to: '/press', label: t('footer.press') },
                { to: '/investor-relations', label: t('footer.investors') },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-xs text-secondary hover:text-accent transition-colors font-medium">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t('footer.support')}</h4>
            <ul className="space-y-2">
              {[
                { to: '/help-center', label: t('footer.helpCenter') },
                { to: '/manage-bookings', label: t('footer.manageBookings') },
                { to: '/cancellation-policy', label: t('footer.cancellations') },
                { to: '/my-trips', label: t('nav.myTrips') },
              ].map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-xs text-secondary hover:text-accent transition-colors font-medium">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider mb-3">{t('footer.contact')}</h4>
            <ul className="space-y-2">
              <li>
                <a href="tel:+911800SMART" className="flex items-center gap-1.5 text-xs text-secondary hover:text-accent transition-colors font-medium">
                  <Phone className="w-3 h-3 shrink-0" /> +91 1800-SMART
                </a>
              </li>
              <li>
                <a href="mailto:support@smarttrip.com" className="flex items-center gap-1.5 text-xs text-secondary hover:text-accent transition-colors font-medium">
                  <Mail className="w-3 h-3 shrink-0" /> support@smarttrip.com
                </a>
              </li>
              <li>
                <Link to="/privacy" className="text-xs text-secondary hover:text-accent transition-colors font-medium">
                  {t('footer.privacyPolicy')}
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-xs text-secondary hover:text-accent transition-colors font-medium">
                  {t('footer.termsOfService')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-8 pt-6 border-t border-theme-border flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-muted">
            © {new Date().getFullYear()} SmartTrip. {t('footer.rights')}
          </p>
        </div>
      </div>
    </footer>
  );
}
