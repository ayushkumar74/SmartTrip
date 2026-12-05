import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, ArrowRight } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';

const categories = [
  { label: 'All', value: 'all' },
  { label: 'Beach', value: 'Beach' },
  { label: 'Mountains', value: 'Mountains' },
  { label: 'Cultural', value: 'Cultural' },
  { label: 'City', value: 'City' },
];

const inspirationDestinations = [
  {
    name: 'Maldives',
    country: 'Maldives',
    category: 'Beach',
    img: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=80',
    desc: 'Crystal lagoons & overwater villas',
  },
  {
    name: 'Ladakh',
    country: 'India',
    category: 'Mountains',
    img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=800&q=80',
    desc: 'High-altitude valleys & monasteries',
  },
  {
    name: 'Rajasthan',
    country: 'India',
    category: 'Cultural',
    img: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    desc: 'Palaces, forts & desert safaris',
  },
  {
    name: 'Singapore',
    country: 'Singapore',
    category: 'City',
    img: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80',
    desc: 'Futuristic skyline & gardens',
  },
  {
    name: 'Bali',
    country: 'Indonesia',
    category: 'Beach',
    img: 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=800&q=80',
    desc: 'Rice terraces & temple sunsets',
  },
  {
    name: 'Paris',
    country: 'France',
    category: 'City',
    img: 'https://images.unsplash.com/photo-1499856871958-5b9627545d1a?auto=format&fit=crop&w=800&q=80',
    desc: 'Romance, art & fine cuisine',
  },
  {
    name: 'Spiti Valley',
    country: 'India',
    category: 'Mountains',
    img: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
    desc: 'Remote landscapes & clear skies',
  },
  {
    name: 'Agra',
    country: 'India',
    category: 'Cultural',
    img: 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=800&q=80',
    desc: 'Home of the Taj Mahal',
  },
];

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

export default function TravelInspiration() {
  const { t } = useSettings();
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('all');

  const filtered = activeCategory === 'all'
    ? inspirationDestinations
    : inspirationDestinations.filter(d => d.category === activeCategory);

  return (
    <section>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-semibold text-accent uppercase tracking-widest mb-1">{t('dashboard.inspiration.eyebrow')}</p>
          <h2 className="text-2xl font-bold text-primary">{t('dashboard.inspiration.title')}</h2>
        </div>
        <button
          onClick={() => navigate('/explore')}
          className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1 group shrink-0 cursor-pointer"
        >
          {t('dashboard.inspiration.seeAll')}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {categories.map(cat => (
          <button
            key={cat.value}
            onClick={() => setActiveCategory(cat.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
              activeCategory === cat.value
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-surface text-secondary border-theme-border hover:border-strong hover:text-primary'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.slice(0, 8).map(dest => (
          <div
            key={dest.name}
            onClick={() => navigate(`/explore?search=${encodeURIComponent(dest.name)}`)}
            className="group cursor-pointer rounded-xl overflow-hidden bg-surface border border-theme-border hover:shadow-md hover:border-strong transition-all duration-200"
          >
            {/* Image */}
            <div className="relative overflow-hidden aspect-[4/3]">
              <ImgWithFallback
                src={dest.img}
                alt={dest.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {/* Category chip */}
              <span className="absolute top-2 left-2 bg-surface/90 backdrop-blur-sm text-primary text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-theme-border">
                {dest.category}
              </span>
            </div>

            {/* Info */}
            <div className="p-3">
              <h3 className="font-bold text-primary text-sm group-hover:text-accent transition-colors">
                {dest.name}
              </h3>
              <p className="text-xs text-secondary mt-0.5 line-clamp-1">{dest.desc}</p>
              <div className="mt-2 flex items-center gap-1 text-xs text-muted">
                <MapPin className="w-3 h-3 shrink-0" />
                {dest.country}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
