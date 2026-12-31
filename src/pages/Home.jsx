import { sortSponsoredProducts } from '../utils/sortSponsoredProducts';
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  Search, Plus, Flame, Smartphone, Laptop, Car, Home as HomeIcon, Shirt, Sofa, Tv, Sparkles, Wrench, ShieldCheck, Store, HelpCircle, BadgeCheck, Package, MapPin, ChevronDown, LayoutGrid } from 'lucide-react';

const NIGERIA_LOCATIONS = [
  'All Nigeria',
  'Lagos State',
  'Abuja (FCT)',
  'Rivers State',
  'Ogun State',
  'Oyo State',
  'Kano State',
  'Enugu State',
  'Delta State',
  'Anambra State',
  'Kaduna State'
];

const CATEGORIES = [
  { id: 'post', label: 'Post ad', icon: Plus, isPost: true },
  { id: 'trending', label: 'Trending', icon: Flame, color: 'text-[#FF5A00]', trending: true },
  { id: 'laptops', label: 'Laptops & Tech', icon: Laptop, color: 'text-[#0B132B]', query: 'Computers' },
  { id: 'phones', label: 'Phones & Tablets', icon: Smartphone, color: 'text-sky-600', query: 'Phones & Tablets' },
  { id: 'vehicles', label: 'Vehicles', icon: Car, color: 'text-blue-700', query: 'Vehicles' },
  { id: 'property', label: 'Property', icon: HomeIcon, color: 'text-emerald-700', query: 'Real Estate' },
  { id: 'fashion', label: 'Fashion', icon: Shirt, color: 'text-pink-600', query: 'Fashion' },
  { id: 'home_furn', label: 'Home & Furniture', icon: Sofa, color: 'text-amber-700', query: 'Home & Furniture' },
  { id: 'electronics', label: 'Electronics', icon: Tv, color: 'text-indigo-700', query: 'Electronics' },
  { id: 'beauty', label: 'Beauty & Care', icon: Sparkles, color: 'text-rose-600', query: 'Health & Beauty' },
  { id: 'services', label: 'Services', icon: Wrench, color: 'text-slate-700', query: 'Services & Jobs' },
  { id: 'all', label: 'All Categories', icon: LayoutGrid, color: 'text-[#FF5A00]', query: 'ALL' },
];

export default function Home() {
  const navigate = useNavigate();
  const [spotlightAds, setSpotlightAds] = useState([]);
  const [latestItems, setLatestItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All Nigeria');

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const now = Date.now();
        const allActive = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((item) => item && item.status !== 'sold' && !item.isSold);

        const activeAds = allActive
          .filter((item) => {
            const hasActiveAd =
              item.adStatus === 'active' &&
              (!item.adExpiresAt || new Date(item.adExpiresAt).getTime() > now);
            const promo = item.promotionSettings;
            const hasActivePromo =
              Boolean(promo?.active) &&
              (!promo?.expiresAt || new Date(promo.expiresAt).getTime() > now);
            return hasActiveAd || hasActivePromo;
          })
          .sort((a, b) => {
            const aSpon = a.adType === 'sponsored' || a.promoTier === 'premium' || a.isPremium ? 1 : 0;
            const bSpon = b.adType === 'sponsored' || b.promoTier === 'premium' || b.isPremium ? 1 : 0;
            if (bSpon !== aSpon) return bSpon - aSpon;
            const aTime = a.adApprovedAt ? new Date(a.adApprovedAt).getTime() : 0;
            const bTime = b.adApprovedAt ? new Date(b.adApprovedAt).getTime() : 0;
            return bTime - aTime;
          })
          .slice(0, 8);

        const fresh = sortSponsoredProducts(allActive).slice(0, 12);

        setSpotlightAds(activeAds);
        setLatestItems(fresh);
        setLoading(false);
      },
      (err) => {
        console.error('Home products listener error:', err);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedLocation !== 'All Nigeria') params.set('location', selectedLocation);
    const qs = params.toString();
    navigate(qs ? `/marketplace?${qs}` : '/marketplace');
  };

  const handleCategoryClick = (cat) => {
    if (cat.isPost) {
      navigate('/addproduct');
      return;
    }
    if (cat.trending) {
      navigate('/marketplace?trending=1');
      return;
    }
    if (cat.query && cat.query !== 'ALL') {
      navigate(`/marketplace?category=${encodeURIComponent(cat.query)}`);
    } else {
      navigate('/marketplace');
    }
  };

  const getCoverImage = (item) =>
    (Array.isArray(item.images) && item.images[0]) ||
    item.imageUrl ||
    (item.img?.startsWith('http') ? item.img : '') ||
    '';

  return (
    <div className="min-h-screen bg-white text-[#0B132B] pb-16">
      {/* 1. JIJI-STYLE TOP SEARCH BAR */}
      <section className="bg-[#0B132B] px-4 pt-4 pb-6 rounded-b-3xl shadow-sm">
        <div className="max-w-5xl mx-auto">
          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative sm:w-48 shrink-0">
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                aria-label="Select Location"
                className="w-full appearance-none bg-white text-[#0B132B] font-semibold text-sm rounded-xl pl-3.5 pr-9 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#FF5A00] cursor-pointer"
              >
                {NIGERIA_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
              />
            </div>

            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="I am looking for..."
                className="w-full bg-white text-[#0B132B] placeholder:text-slate-400 text-sm font-medium rounded-xl pl-4 pr-12 py-3.5 focus:outline-none focus:ring-2 focus:ring-[#FF5A00]"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-slate-600 hover:text-[#FF5A00] cursor-pointer transition-colors"
              >
                <Search size={19} />
              </button>
            </div>
          </form>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 space-y-10 mt-5">
        {/* 2. QUICK ACTION PILLS */}
        <section className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/escrow')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 text-[#0B132B] text-xs font-bold cursor-pointer transition-colors"
          >
            <ShieldCheck size={15} className="text-indigo-600" /> Escrow Protection
          </button>
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-[#0B132B] text-xs font-bold cursor-pointer transition-colors"
          >
            <Store size={15} className="text-emerald-600" /> How to sell
          </button>
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-[#0B132B] text-xs font-bold cursor-pointer transition-colors"
          >
            <BadgeCheck size={15} className="text-[#FF5A00]" /> Verified Deals
          </button>
          <button
            type="button"
            onClick={() => navigate('/marketplace')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[#0B132B] text-xs font-bold cursor-pointer transition-colors"
          >
            <HelpCircle size={15} className="text-slate-600" /> How to buy
          </button>
        </section>

        {/* 3. JIJI-STYLE 4-COLUMN CATEGORY GRID */}
        <section>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-x-3 gap-y-5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat)}
                  className="group flex flex-col items-center text-center gap-2 cursor-pointer"
                >
                  <div
                    className={`w-full aspect-square max-w-[76px] rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                      cat.isPost
                        ? 'bg-[#FF5A00] text-white shadow-sm'
                        : 'bg-[#F4F5F7] group-hover:bg-slate-200/80'
                    }`}
                  >
                    {cat.isPost ? (
                      <div className="w-9 h-9 rounded-full bg-white text-[#FF5A00] flex items-center justify-center">
                        <Icon size={22} strokeWidth={2.75} />
                      </div>
                    ) : (
                      <Icon size={28} strokeWidth={1.8} className={cat.color} />
                    )}
                  </div>
                  <span className="text-[11px] sm:text-xs font-medium text-slate-800 leading-tight line-clamp-2">
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. AMAZON-STYLE SPONSORED SPOTLIGHT */}
        {spotlightAds.length > 0 && (
          <section className="space-y-4 pt-2 border-t border-slate-100">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#0B132B] tracking-tight">
                  Sponsored Spotlight
                </h2>
                <p className="text-xs text-slate-500">Featured verified deals across Nigeria</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/marketplace')}
                className="text-xs font-bold text-[#0B132B] underline underline-offset-4 hover:text-[#FF5A00] cursor-pointer"
              >
                See all
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 sm:gap-x-4 gap-y-6 sm:gap-y-7">
              {spotlightAds.map((ad) => {
                const coverImg = getCoverImage(ad);
                const isSponsoredTier =
                  ad.adType === 'sponsored' || ad.promoTier === 'premium' || ad.isPremium;

                return (
                  <div
                    key={ad.id}
                    onClick={() => navigate(`/product/${ad.id}`)}
                    className="group cursor-pointer flex flex-col"
                  >
                    <div className="relative aspect-square w-full bg-[#F6F6F6] rounded-xl overflow-hidden flex items-center justify-center p-3">
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={ad.title}
                          loading="lazy"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package size={36} className="text-slate-300" />
                      )}
                    </div>

                    <div className="pt-2 space-y-1">
                      <span
                        className={`inline-block text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isSponsoredTier
                            ? 'bg-orange-50 text-[#FF5A00] border border-orange-200/80'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {isSponsoredTier ? 'Sponsored' : 'Ad'}
                      </span>
                      <h3 className="text-sm font-bold text-[#0B132B] line-clamp-1 group-hover:text-[#FF5A00] transition-colors">
                        {ad.title}
                      </h3>
                      <p className="text-sm font-black text-[#0B132B]">
                        ₦{Number(ad.price || 0).toLocaleString('en-NG')}
                      </p>
                      {(ad.location || ad.adTargetLocation) && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                          <MapPin size={11} className="shrink-0" />
                          {ad.location || ad.adTargetLocation}
                        </p>
                      )}
                      <span className="inline-block text-xs font-medium text-[#0B132B] underline underline-offset-4 pt-0.5 group-hover:text-[#FF5A00]">
                        Shop now
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. AMAZON-STYLE FRESH LISTINGS GRID */}
        <section className="space-y-4 pt-2 border-t border-slate-100">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#0B132B] tracking-tight">
                Fresh on Bold.ng
              </h2>
              <p className="text-xs text-slate-500">Latest items from verified sellers</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/marketplace')}
              className="text-xs font-bold text-[#0B132B] underline underline-offset-4 hover:text-[#FF5A00] cursor-pointer"
            >
              Browse marketplace
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="space-y-2 animate-pulse">
                  <div className="aspect-square bg-[#F6F6F6] rounded-xl" />
                  <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                  <div className="h-3.5 bg-slate-200 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : latestItems.length === 0 ? (
            <div className="bg-[#F6F6F6] rounded-2xl p-8 text-center text-sm text-slate-500">
              No listings available yet. Click <strong>Post ad</strong> above to list your first item.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-3 sm:gap-x-4 gap-y-6 sm:gap-y-7">
              {latestItems.map((item) => {
                const coverImg = getCoverImage(item);
                return (
                  <div
                    key={item.id}
                    onClick={() => navigate(`/product/${item.id}`)}
                    className="group cursor-pointer flex flex-col"
                  >
                    <div className="aspect-square w-full bg-[#F6F6F6] rounded-xl overflow-hidden flex items-center justify-center p-3">
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package size={36} className="text-slate-300" />
                      )}
                    </div>

                    <div className="pt-2.5 space-y-1">
                      <h3 className="text-sm font-bold text-[#0B132B] line-clamp-1 group-hover:text-[#FF5A00] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm font-black text-[#0B132B]">
                        ₦{Number(item.price || 0).toLocaleString('en-NG')}
                      </p>
                      <span className="inline-block text-xs font-medium text-[#0B132B] underline underline-offset-4 pt-0.5 group-hover:text-[#FF5A00]">
                        Shop now
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. BOLD.NG CORPORATE HEADQUARTERS & ABOUT SECTION */}
        <section className="bg-[#0B132B] text-white rounded-3xl overflow-hidden shadow-lg grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 relative min-h-[260px] bg-slate-900">
            <img
              src="/bold-hq.jpg"
              alt="Bold.ng Corporate Headquarters"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4 bg-[#0B132B]/90 backdrop-blur-sm border border-white/15 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest text-[#FF5A00]">
              Bold.ng Vision &amp; Headquarters
            </div>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#FF5A00]">
              CAC-Registered Nigerian Marketplace
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              About Bold.ng — Built for Safe, Nationwide Commerce
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Bold.ng is Nigeria&apos;s 2-in-1 hybrid marketplace combining structured retail with local classifieds. Whether you are buying verified gadgets, vehicles, property, or everyday essentials—or growing your business across all 36 states and the FCT—Bold.ng connects buyers and sellers directly with built-in anti-scam safeguards and optional Escrow protection for verified merchants.
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pt-1 text-xs">
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-black text-white">Verified Escrow</div>
                <div className="text-slate-400 mt-0.5">Protected checkout for registered merchants</div>
              </div>
              <div className="bg-white/5 border border-white/10 rounded-xl p-3">
                <div className="font-black text-white">Direct Classifieds</div>
                <div className="text-slate-400 mt-0.5">Instant WhatsApp, Call &amp; in-app chat</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/marketplace')}
                className="bg-[#FF5A00] hover:bg-[#e05000] text-white font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl cursor-pointer transition-colors"
              >
                Explore Marketplace
              </button>
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider px-5 py-3 rounded-xl cursor-pointer transition-colors"
              >
                Start Selling Free
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}