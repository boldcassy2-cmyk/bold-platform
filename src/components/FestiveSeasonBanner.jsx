import React, { useState, useMemo } from 'react';
import { Sparkles, X, Gift, Snowflake } from 'lucide-react';

const BULB_COLORS = [
  'bg-[#FF6B00] shadow-[0_0_8px_#FF6B00]',
  'bg-amber-300 shadow-[0_0_8px_#FCD34D]',
  'bg-emerald-400 shadow-[0_0_8px_#34D399]',
  'bg-rose-400 shadow-[0_0_8px_#FB7185]',
  'bg-sky-300 shadow-[0_0_8px_#7DD3FC]'
];

export default function FestiveSeasonBanner({ onExploreDeals, onListItem }) {
  const [dismissed, setDismissed] = useState(false);

  const seasonState = useMemo(() => {
    const now = new Date();
    const month = now.getMonth(); // 11 = December, 0 = January
    const day = now.getDate();

    // Auto-hide after January 6
    if (month === 0 && day > 6) return null;
    // Active throughout December and Jan 1-6
    if (month !== 11 && month !== 0) return null;

    if (month === 11 && day >= 24 && day <= 26) {
      return {
        tag: 'SEASON GREETINGS',
        headline: 'Merry Christmas from Bold.ng — Shop Verified Holiday Deals, Hotels & Gifts',
        cta: 'Explore Holiday Deals'
      };
    }

    if ((month === 11 && day >= 31) || (month === 0 && day <= 5)) {
      return {
        tag: 'NEW YEAR EDITION',
        headline: 'Happy New Year from Bold.ng — Start 2027 Buying & Selling Safely',
        cta: 'Browse Marketplace'
      };
    }

    // Early/Mid December: festive season vibe without saying Merry Christmas yet
    return {
      tag: "DECEMBER FESTIVE SEASON",
      headline: "The Festive Season Is Here — Discover Holiday Deals, Shortlets, Schools & Services",
      cta: "Shop Festive Deals"
    };
  }, []);

  if (dismissed || !seasonState) return null;

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#0B132B] via-[#16223F] to-[#0B132B] text-white border-b border-amber-400/30">
      {/* Subtle Google-Doodle style glowing fairy-light garland along top edge */}
      <div className="w-full flex items-center justify-between px-2 pt-0.5 pointer-events-none select-none" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, idx) => (
          <span
            key={idx}
            className={`w-1.5 h-1.5 rounded-full animate-pulse ${BULB_COLORS[idx % BULB_COLORS.length]}`}
            style={{ animationDelay: `${(idx % 5) * 220}ms` }}
          />
        ))}
      </div>

      {/* Decorative background sparkles/snowflakes */}
      <Snowflake
        size={36}
        className="absolute -left-2 top-1/2 -translate-y-1/2 text-sky-200/10 rotate-12 pointer-events-none"
      />
      <Sparkles
        size={34}
        className="absolute right-12 top-1/2 -translate-y-1/2 text-amber-300/15 pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-full bg-[#FF6B00]/20 border border-[#FF6B00]/50 text-amber-300 font-black text-[10px] tracking-wider uppercase">
            <Gift size={12} className="text-[#FF6B00]" />
            {seasonState.tag}
          </span>
          <p className="truncate font-semibold text-slate-100">
            {seasonState.headline}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {typeof onExploreDeals === 'function' && (
            <button
              type="button"
              onClick={onExploreDeals}
              className="hidden sm:inline-flex items-center gap-1 bg-[#FF6B00] hover:bg-orange-500 text-white font-bold text-[11px] px-2.5 py-1 rounded-full transition-colors cursor-pointer shadow-sm"
            >
              <Sparkles size={12} />
              {seasonState.cta}
            </button>
          )}
          {typeof onListItem === 'function' && (
            <button
              type="button"
              onClick={onListItem}
              className="hidden md:inline-flex items-center text-amber-300 hover:text-white font-bold text-[11px] px-2 py-1 rounded-full border border-amber-300/30 hover:border-amber-300 transition-colors cursor-pointer"
            >
              + Post Holiday Offer
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Close festive banner"
            className="p-1 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}