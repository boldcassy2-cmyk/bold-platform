import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  increment,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import {
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Store
} from 'lucide-react';

const toMs = (val) => {
  if (!val) return 0;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  if (val?.seconds) return val.seconds * 1000;
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

export default function AdBannerSpotlight() {
  const navigate = useNavigate();
  const [sponsoredItems, setSponsoredItems] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Listen to active sponsored ads (single-field query avoids composite index errors)
  useEffect(() => {
    const q = query(
      collection(db, 'products'),
      where('adStatus', '==', 'active')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        const active = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((item) => {
            const expiresMs = toMs(item.adExpiresAt) || toMs(item.promotionSettings?.expiresAt);
            return !expiresMs || expiresMs > now;
          })
          .sort((a, b) => Number(b.boostWeight || 0) - Number(a.boostWeight || 0))
          .slice(0, 12);

        setSponsoredItems(active);
      },
      (err) => {
        console.error('Ad spotlight load error:', err);
      }
    );

    return () => unsub();
  }, []);

  const slides = useMemo(() => {
    const productSlides = sponsoredItems.map((p) => {
      const priceNum = Number(p.price || 0);
      const oldPriceNum = Number(p.originalPrice || 0);
      const hasDiscount = oldPriceNum > priceNum && priceNum > 0;
      const discountPct = hasDiscount
        ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
        : 0;

      const trustLabel =
        p.ninVerified && p.cacVerified
          ? 'NIN + CAC Verified'
          : p.cacVerified
          ? 'CAC Verified'
          : p.ninVerified
          ? 'NIN Verified'
          : p.isVerified
          ? 'Verified Seller'
          : 'Escrow Protected';

      return {
        id: p.id,
        type: 'product',
        badge: hasDiscount ? `Sponsored Deal \u2022 -${discountPct}%` : 'Sponsored Deal',
        trustLabel,
        title: p.title || p.name || 'Featured Bold.ng Deal',
        subtitle: `${'\u20A6'}${priceNum.toLocaleString('en-NG')}${p.location ? ` \u2022 ${p.location}` : ''} \u2014 Ask seller privately or check out with Bold-Escrow.`,
        image: p.image || (Array.isArray(p.images) && p.images[0]) || '/bold-hq.jpg',
        ctaLabel: 'View Deal',
        secondaryLabel: 'Start Selling Free',
        secondaryTarget: '/signup',
        target: `/product/${p.id}`
      };
    });

    const conversionSlides = [
      {
        id: 'trust_escrow_promo',
        type: 'promo',
        badge: 'Bold-Escrow Protection',
        trustLabel: '3-Step Payment Safety',
        title: 'Tired of worrying before paying an online seller?',
        subtitle: 'Buy with Bold-Escrow on www.thebold.com.ng. Funds are released to the seller after you receive and confirm your item.',
        image: null,
        ctaLabel: 'Create Free Account',
        secondaryLabel: null,
        secondaryTarget: null,
        target: '/signup'
      },
      {
        id: 'seller_signup_promo',
        type: 'promo',
        badge: 'For Sellers & Merchants',
        trustLabel: 'NIN / CAC Badges Live',
        title: 'Stop losing serious buyers to "DM for price" stress.',
        subtitle: 'List real items, get a Verified Seller badge, chat privately in your inbox, and track every escrow payout clearly.',
        image: null,
        ctaLabel: 'Open Free Store',
        secondaryLabel: null,
        secondaryTarget: null,
        target: '/signup'
      }
    ];

    return [...productSlides, ...conversionSlides];
  }, [sponsoredItems]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const current = slides[safeIndex];

  const trackClick = async (slide, clickedTarget) => {
    try {
      const user = auth.currentUser;
      await addDoc(collection(db, 'app_telemetry'), {
        userId: user?.uid || 'guest',
        email: user?.email || 'guest',
        action: 'AD_SPOTLIGHT_CLICK',
        details: {
          slideType: slide.type,
          slideId: slide.id,
          title: String(slide.title || '').slice(0, 80),
          target: clickedTarget
        },
        timestamp: serverTimestamp(),
        clientLocalDateTime: new Date().toLocaleString('en-NG')
      });
    } catch (err) {
      console.error('Ad click log warning:', err);
    }

    if (slide.type === 'product' && clickedTarget === slide.target) {
      try {
        await updateDoc(doc(db, 'products', slide.id), {
          adContactClicks: increment(1)
        });
      } catch (err) {
        console.error('Sponsored click counter warning:', err);
      }
    }
  };

  const handleGo = (slide, target) => {
    void trackClick(slide, target);
    navigate(target);
  };

  if (!current) return null;

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#FF5A00]/30 bg-gradient-to-br from-[#060B19] via-[#0D152D] to-[#1A120B] p-4 sm:p-6 shadow-2xl"
    >
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4 sm:gap-6">
        {current.image ? (
          <button
            type="button"
            onClick={() => handleGo(current, current.target)}
            className="w-full md:w-[340px] lg:w-[420px] h-52 sm:h-60 md:h-56 rounded-2xl overflow-hidden border border-white/15 bg-[#060B19] shrink-0 flex items-center justify-center p-2 cursor-pointer group"
          >
            <img
              src={current.image}
              alt={current.title}
              className="w-full h-full object-contain group-hover:scale-[1.03] transition-transform duration-300"
            />
          </button>
        ) : (
          <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl bg-[#FF5A00]/15 border border-[#FF5A00]/30 flex items-center justify-center shrink-0">
            {current.id === 'seller_signup_promo' ? (
              <Store size={32} className="text-[#FF5A00]" />
            ) : (
              <ShieldCheck size={32} className="text-[#FF5A00]" />
            )}
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FF5A00] text-white text-[10px] font-black uppercase tracking-wider">
                <Sparkles size={11} /> {current.badge}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
                <CheckCircle2 size={11} /> {current.trustLabel}
              </span>
            </div>

            <h2 className="text-base sm:text-xl lg:text-2xl font-black text-white leading-snug line-clamp-2">
              {current.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
              {current.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleGo(current, current.target)}
                className="inline-flex items-center gap-1.5 bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs sm:text-sm font-black px-4 py-2.5 rounded-xl transition-colors cursor-pointer shadow-lg shadow-[#FF5A00]/20"
              >
                {current.ctaLabel} <ArrowRight size={15} />
              </button>

              {current.secondaryLabel && current.secondaryTarget && (
                <button
                  type="button"
                  onClick={() => handleGo(current, current.secondaryTarget)}
                  className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition-colors cursor-pointer"
                >
                  {current.secondaryLabel}
                </button>
              )}
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)}
                  aria-label="Previous featured ad"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.15] border border-white/10 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                <div className="flex items-center gap-1.5 px-1">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Show slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === safeIndex ? 'w-5 bg-[#FF5A00]' : 'w-1.5 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                  aria-label="Next featured ad"
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.15] border border-white/10 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}