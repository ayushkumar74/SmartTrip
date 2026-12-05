import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RECOMMENDED_TRIPS } from '../../mock/travelData';
import { MapPin, ArrowRight, Calendar } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';

function ImgWithFallback({ src, alt, className }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`${className} bg-elevated flex items-center justify-center`}>
        <MapPin className="w-8 h-8 text-muted" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />;
}

export default function RecommendedTrips() {
  const { formatCurrency, t } = useSettings();
  const navigate = useNavigate();

  return (
    <section>
      {/* Section header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <p className="text-xs font-semibold text-accent uppercase tracking-widest mb-1">{t('dashboard.recommended.eyebrow')}</p>
          <h2 className="text-2xl font-bold text-primary">{t('dashboard.recommended.title')}</h2>
        </div>
        <button
          onClick={() => navigate('/explore')}
          className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 group shrink-0 cursor-pointer"
        >
          {t('common.viewAll')} <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Horizontal scroll — hidden scrollbar */}
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-1 px-1">
        {RECOMMENDED_TRIPS.map((trip) => (
          <div
            key={trip.id}
            onClick={() => navigate(`/explore?search=${encodeURIComponent(trip.destination)}`)}
            className="min-w-[220px] w-[220px] shrink-0 cursor-pointer group rounded-xl overflow-hidden bg-surface border border-theme-border hover:shadow-md hover:border-strong transition-all duration-200"
          >
            {/* Image */}
            <div className="relative overflow-hidden h-36">
              <ImgWithFallback
                src={trip.imageUrl}
                alt={trip.destination}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {/* Country badge */}
              <span className="absolute top-2 left-2 bg-surface/90 backdrop-blur-sm text-primary text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border border-theme-border">
                {trip.country}
              </span>
            </div>

            {/* Card body */}
            <div className="p-3">
              <h3 className="font-bold text-primary text-sm group-hover:text-accent transition-colors">
                {trip.destination}
              </h3>
              <p className="text-xs text-secondary mt-0.5 line-clamp-2 leading-relaxed">{trip.description}</p>

              <div className="mt-3 pt-2.5 border-t border-theme-border flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-muted font-medium">{t('dashboard.recommended.from')}</div>
                  <div className="text-sm font-bold text-primary">
                    {formatCurrency(parseInt(String(trip.budget).replace(/[^0-9]/g, ''), 10) || 25000, 'INR')}
                  </div>
                </div>
                <div className="flex items-center gap-0.5 text-[10px] text-muted font-medium">
                  <Calendar className="w-3 h-3" />
                  {trip.bestTime || t('dashboard.recommended.yearRound')}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tags row */}
      <div className="flex flex-wrap gap-2 mt-4">
        {['Mountains', 'Beach', 'Adventure', 'Cultural', 'Luxury', 'Romantic', 'Nature'].map((tag) => (
          <button
            key={tag}
            onClick={() => navigate(`/explore?category=${tag}`)}
            className="px-3 py-1 text-xs font-semibold rounded-full bg-surface border border-theme-border text-secondary hover:bg-elevated hover:border-strong transition-colors cursor-pointer"
          >
            {tag}
          </button>
        ))}
      </div>
    </section>
  );
}
