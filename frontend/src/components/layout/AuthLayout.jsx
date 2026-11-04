import React, { useState, useEffect } from 'react';
import { Plane, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../ui/BrandLogo';

const SLIDES = [
  {
    image: '/images/auth/auth-bg-1.jpg',
    category: 'SMARTTRIP EXPLORE',
    headline: 'Find your next escape.',
    supporting: 'Discover destinations that match the way you love to travel.',
  },
  {
    image: '/images/auth/auth-bg-2.jpg',
    category: 'SMARTTRIP PLAN',
    headline: 'Plan less. Travel more.',
    supporting: 'Build smarter itineraries around your flights, stays and interests.',
  },
  {
    image: '/images/auth/auth-bg-3.jpg',
    category: 'SMARTTRIP BOOK',
    headline: 'Your whole trip, in one place.',
    supporting: 'Search, compare and manage your travel plans from one simple platform.',
  }
];

export default function AuthLayout({ children, isModal = false, onClose }) {
  const [activeIndex, setActiveIndex] = useState(0);

  // Auto-rotate every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  // Lock body scroll and handle Escape key when presented as modal
  useEffect(() => {
    if (!isModal) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModal, onClose]);

  const cardContent = (
    <section
      className="relative z-20 flex w-full max-w-[900px] flex-row rounded-[24px] bg-white shadow-[0_22px_70px_rgba(0,0,0,0.18)] overflow-hidden max-h-[92dvh] sm:max-h-[90dvh]"
      style={{
        animation: 'authCardIn 420ms cubic-bezier(.22,1,.36,1) both',
      }}
    >
      {/* Left Panel: Travel Carousel (hidden on small screens) */}
      <div className="relative hidden w-1/2 overflow-hidden bg-slate-900 md:block">
        {SLIDES.map((slide, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === activeIndex ? 'opacity-100 z-10' : 'opacity-0 z-0'
            }`}
          >
            <img
              src={slide.image}
              alt=""
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "low"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-slate-900/40 mix-blend-multiply" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent" />
            
            <div className="absolute bottom-10 left-8 right-8 text-white">
              <span className="mb-2 block text-[10px] font-bold tracking-[0.2em] text-white/80">
                {slide.category}
              </span>
              <h2 className="mb-2 text-[22px] font-black leading-tight tracking-tight">
                {slide.headline}
              </h2>
              <p className="text-[13px] leading-relaxed text-white/80">
                {slide.supporting}
              </p>
            </div>
          </div>
        ))}
        
        {/* Indicators */}
        <div className="absolute bottom-5 left-8 z-20 flex gap-2">
          {SLIDES.map((_, index) => (
            <button
              key={index}
              onClick={() => setActiveIndex(index)}
              aria-label={`Go to slide ${index + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === activeIndex
                  ? 'w-6 bg-brand-500 shadow-[0_0_8px_rgba(37,99,235,0.8)]'
                  : 'w-2 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Right Panel: Form Card */}
      <div
        className="relative w-full md:w-1/2 px-6 py-6 sm:px-8 sm:py-6 overflow-y-auto scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Optional Close Button in Modal Mode */}
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 z-30 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* SmartTrip Logo */}
        <div className="mb-4 flex justify-center">
          <BrandLogo size="lg" to="/" />
        </div>

        {children}
      </div>
    </section>
  );

  return (
    <>
      <style>{`
        @keyframes authCardIn {
          from {
            opacity: 0;
            transform: translate3d(0, 14px, 0) scale(.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }
      `}</style>

      {isModal ? (
        <div
          className="fixed inset-0 z-[300] flex items-center justify-center p-3 sm:p-4 md:p-6 bg-slate-950/65 backdrop-blur-sm overflow-hidden box-border"
          onClick={(e) => {
            if (e.target === e.currentTarget && onClose) {
              onClose();
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-label="SmartTrip Authentication"
        >
          {cardContent}
        </div>
      ) : (
        <main className="relative flex h-[100dvh] min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#F6F8FB] px-4 py-4 sm:px-6 lg:px-8 box-border">
          {cardContent}
        </main>
      )}
    </>
  );
}