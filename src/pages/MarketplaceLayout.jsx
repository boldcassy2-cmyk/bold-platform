import AdBannerSpotlight from '../components/AdBannerSpotlight';
import { db } from '../firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import React, { useState, useMemo , useEffect, useRef } from 'react';
import { useNavigate , useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Store,
  Package,
  ShieldCheck,
  ShoppingCart,
  MessageSquare,
  Layers,
  Tag,
  RotateCcw,
  SlidersHorizontal,
  UserCheck,
  Eye
} from 'lucide-react';

// --- UNIFIED BOLD.NG CATEGORIES (SYNCED WITH ADDPRODUCT & SELLERDASHBOARD) ---
const UNIFIED_CATEGORY_MAP = {
  "Computers": ["Laptops", "Desktops", "Monitors", "Computer Accessories", "Printers & Scanners"],
  "Phones & Tablets": ["Smartphones", "Tablets", "Smartwatches", "Phone Accessories"],
  "Electronics": ["TVs & Displays", "Audio & Speakers", "Cameras", "Gaming Consoles", "Solar & Inverters"],
  "Vehicles": ["Cars", "SUVs & Trucks", "Motorcycles", "Vehicle Parts"],
  "Real Estate": ["Apartments & Flats", "Houses", "Land & Plots", "Commercial Property", "Shortlet"],
  "Fashion": ["Men Clothing", "Women Clothing", "Shoes", "Bags & Watches", "Jewelry"],
  "Home & Furniture": ["Living Room", "Bedroom", "Kitchen Appliances", "Office Furniture"],
  "Health & Beauty": ["Skincare", "Perfumes", "Hair Care", "Makeup"],
  "Services & Jobs": ["Tech & IT", "Repairs", "Logistics", "Artisans & Handwork", "Professional Services"],
  "Others": ["General", "Supermarket & Groceries", "Agriculture", "Events & Rentals"]
};

const MERCHANT_CATEGORY_MAP = UNIFIED_CATEGORY_MAP;
const SOLO_CATEGORY_MAP = UNIFIED_CATEGORY_MAP;

// Legacy category aliases so older listings still appear under the new categories
const LEGACY_CATEGORY_ALIASES = {
  "Electronics & Computing": ["Computers", "Phones & Tablets", "Electronics"],
  "Electronics, Phones & Repairs": ["Computers", "Phones & Tablets", "Electronics"],
  "Phones & Computing Accessories": ["Computers", "Phones & Tablets"],
  "Fashion & Apparel": ["Fashion"],
  "Fashion, Tailoring & Thrift (Okirika)": ["Fashion"],
  "Home, Kitchen & Appliances": ["Home & Furniture"],
  "Home, Cleaning & Domestic Services": ["Home & Furniture", "Services & Jobs"],
  "Health, Beauty & Personal Care": ["Health & Beauty"],
  "Beauty, Grooming & Personal Care": ["Health & Beauty"],
  "Vehicles & Automotive Sales": ["Vehicles"],
  "Automotive & Industrial": ["Vehicles"],
  "Real Estate & Accommodation": ["Real Estate"],
  "Artisans, Handwork & Construction": ["Services & Jobs"],
  "Auto Services & Roadside Repairs": ["Services & Jobs"],
  "Digital, Logistics & Professional Services": ["Services & Jobs"]
};

const matchesCategory = (itemCategory, selectedCat) => {
  if (selectedCat === 'All') return true;
  if (itemCategory === selectedCat) return true;
  const aliases = LEGACY_CATEGORY_ALIASES[itemCategory];
  return Array.isArray(aliases) && aliases.includes(selectedCat);
};

const CONDITION_LABELS = {
  brand_new: 'Brand New',
  uk_used: 'UK Used',
  nigerian_used: 'Nigerian Used',
  refurbished: 'Refurbished',
  used: 'Used / Service'
};

function buildWhatsAppUrl(rawPhone, message = '') {
  if (!rawPhone) return null;
  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  } else if (digits.length === 10) {
    digits = `234${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) {
    return null;
  }
  const encodedText = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${encodedText}`;
}

export default function MarketplaceLayout({
  items = [],
  onTriggerCheckout,
  onAddToCart,
  cartItems = [],
  onViewCart
}) {
  const navigate = useNavigate();
  const trackedImpressionsRef = useRef(new Set());

  const isLivePromoItem = (item) => {
    const promo = item?.promotionSettings;
    if (!promo || promo.active === false) return false;
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() < Date.now()) return false;
    return Boolean(promo.adPlacement);
  };

  const trackPromoImpression = (id) => {
    if (!db || !id || trackedImpressionsRef.current.has(id)) return;
    trackedImpressionsRef.current.add(id);
    queueMicrotask(() => {
      updateDoc(doc(db, 'products', id), {
        'promotionSettings.impressions': increment(1)
      }).catch(() => {});
    });
  };

  const handleOpenProduct = (item, id) => {
    if (db && id && isLivePromoItem(item)) {
      updateDoc(doc(db, 'products', id), {
        'promotionSettings.clicks': increment(1)
      }).catch(() => {});
    }
    navigate(`/product/${id}`);
  };

  const [sellerTab, setSellerTab] = useState('all'); // 'all' | 'merchant' | 'solo'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSubCategory, setSelectedSubCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllMobileCats, setShowAllMobileCats] = useState(false);
  const [searchParams] = useSearchParams();
  const [isTrendingMode, setIsTrendingMode] = useState(false);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const catParam = searchParams.get('category') || 'All';
    const locParam = searchParams.get('location') || 'All';
    const trendingParam = searchParams.get('trending') === '1';

    setSearchQuery(qParam);
    setSelectedCategory(catParam || 'All');
    setSelectedSubCategory('All');
    setSelectedLocation(locParam || 'All');
    setIsTrendingMode(trendingParam);
  }, [searchParams]);

  const counts = useMemo(() => {
    const soloCount = items.filter((item) => item.sellerType === 'solo').length;
    const merchantCount = items.length - soloCount;
    return { all: items.length, merchant: merchantCount, solo: soloCount };
  }, [items]);

  const tabItems = useMemo(() => {
    if (sellerTab === 'solo') return items.filter((i) => i.sellerType === 'solo');
    if (sellerTab === 'merchant') return items.filter((i) => i.sellerType !== 'solo');
    return items;
  }, [items, sellerTab]);

  const activeCategoryMap = useMemo(() => {
    if (sellerTab === 'merchant') return MERCHANT_CATEGORY_MAP;
    if (sellerTab === 'solo') return SOLO_CATEGORY_MAP;
    return { ...MERCHANT_CATEGORY_MAP, ...SOLO_CATEGORY_MAP };
  }, [sellerTab]);

  const availableCategories = useMemo(() => {
    const stocked = Object.keys(activeCategoryMap).filter((cat) =>
      tabItems.some((item) => matchesCategory(item.category, cat))
    );
    return ['All', ...stocked];
  }, [activeCategoryMap, tabItems]);

  const availableSubCategories = useMemo(() => {
    if (selectedCategory === 'All') return [];
    const subs = (activeCategoryMap[selectedCategory] || []).filter((sub) =>
      tabItems.some(
        (item) => matchesCategory(item.category, selectedCategory) && item.subCategory === sub
      )
    );
    return subs.length > 0 ? ['All', ...subs] : [];
  }, [activeCategoryMap, selectedCategory, tabItems]);

  const categoryCounts = useMemo(() => {
    const map = {};
    tabItems.forEach((item) => {
      if (item.category) {
        map[item.category] = (map[item.category] || 0) + 1;
      }
    });
    return map;
  }, [tabItems]);

  const availableLocations = useMemo(() => {
    const set = new Set(['Lagos Hub', 'Abuja Hub', 'Port Harcourt Hub']);
    items.forEach((item) => {
      const loc = (item.area || item.location || '').trim();
      if (loc) set.add(loc);
    });
    return ['All', ...Array.from(set).sort()];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return tabItems.filter((item) => {
      if (selectedCategory !== 'All' && !matchesCategory(item.category, selectedCategory)) return false;
      if (selectedSubCategory !== 'All' && item.subCategory !== selectedSubCategory) return false;
      if (selectedLocation !== 'All') {
        const itemLoc = (item.area || item.location || '').trim().toLowerCase();
        if (itemLoc !== selectedLocation.toLowerCase()) return false;
      }
      if (q) {
        const s = item.specifications || {};
        const haystack = [
          item.title,
          item.category,
          item.subCategory,
          item.location,
          item.area,
          item.description,
          s.brand || item.brand,
          s.model || item.model,
          s.ram || item.ram,
          s.storage || item.storage
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
            return true;
    }).sort((a, b) => {
      const rank = (x) => { if (x.adStatus && x.adStatus !== 'active') return 0; if (x.adExpiresAt && new Date(x.adExpiresAt) < new Date()) return 0; return (x.promoTier === 'premium' || x.isPremium ? 2 : (x.promoTier === 'promoted' || x.isPromoted ? 1 : 0)); };
      return rank(b) - rank(a);
    });
  }, [tabItems, selectedCategory, selectedSubCategory, selectedLocation, searchQuery]);

  const handleTabSwitch = (nextTab) => {
    setSellerTab(nextTab);
    setSelectedCategory('All');
    setSelectedSubCategory('All');
    setShowAllMobileCats(false);
  };

  const handleCategorySelect = (cat) => {
    setSelectedCategory(cat);
    setSelectedSubCategory('All');
    setShowAllMobileCats(false);
  };

  const handleResetFilters = () => {
    setSellerTab('all');
    setSelectedCategory('All');
    setSelectedSubCategory('All');
    setSelectedLocation('All');
    setSearchQuery('');
    setShowAllMobileCats(false);
  };

  const hasActiveFilters =
    sellerTab !== 'all' ||
    selectedCategory !== 'All' ||
    selectedSubCategory !== 'All' ||
    selectedLocation !== 'All' ||
    searchQuery.trim() !== '';

  return (
    <div className="min-h-screen bg-white text-[#0B132B] pb-16 overflow-x-hidden">
      {/* SLEEK JIJI-STYLE TOP SEARCH & LOCATION BAR */}
      <div className="bg-[#0B132B] text-white px-4 pt-4 pb-5 rounded-b-3xl shadow-sm">
        <div className="max-w-6xl mx-auto space-y-3">
          {/* Location + Search Row */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative sm:w-52 shrink-0">
              <MapPin
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF5A00] pointer-events-none"
              />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                aria-label="Filter by location"
                className="w-full bg-white text-[#0B132B] font-semibold text-sm rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#FF5A00] cursor-pointer"
              >
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === 'All' ? 'All Nigeria' : loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="I am looking for phones, laptops, fashion, services..."
                className="w-full bg-white text-[#0B132B] placeholder:text-slate-400 text-sm font-medium rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#FF5A00]"
              />
            </div>
          </div>

          {/* Bold.ng Site & Promo Engagement Banner */}
          <div className="mb-3 rounded-xl bg-gradient-to-r from-[#FF5A00] via-orange-500 to-amber-500 p-3 sm:px-4 sm:py-3 text-white shadow-lg flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black tracking-tight">
                Shop Safely with BOLD-ESCROW • Zero Scams, Verified Sellers
              </p>
              <p className="text-[11px] sm:text-xs text-white/90 font-medium">
                List your products free or sponsor your hot deals to reach buyers across Nigeria.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="/signup"
                className="px-3 py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-900 text-white text-xs font-extrabold transition-colors"
              >
                Sell Free
              </a>
              <a
                href="/promotions"
                className="px-3 py-1.5 rounded-lg bg-white text-[#0B132B] hover:bg-slate-100 text-xs font-extrabold transition-colors"
              >
                Sponsor Ad
              </a>
            </div>
          </div>

          {/* Compact Seller Type Switcher Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => handleTabSwitch('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                sellerTab === 'all'
                  ? 'bg-[#FF5A00] text-white'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <span>All Listings</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('merchant')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                sellerTab === 'merchant'
                  ? 'bg-white text-[#0B132B]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <ShieldCheck size={13} className={sellerTab === 'merchant' ? 'text-[#FF5A00]' : 'text-emerald-400'} />
              <span>Escrow Stores</span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('solo')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                sellerTab === 'solo'
                  ? 'bg-white text-[#0B132B]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <Store size={13} className={sellerTab === 'solo' ? 'text-[#FF5A00]' : 'text-sky-300'} />
              <span>Direct Classifieds</span>
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="max-w-6xl mx-auto px-4 pt-5 space-y-5">
        {/* HORIZONTAL SCROLLABLE CATEGORY PILL BAR */}
        <div className="space-y-2.5 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {availableCategories.map((cat) => {
              const count = cat === 'All' ? tabItems.length : categoryCounts[cat] || 0;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategorySelect(cat)}
                  className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#0B132B] text-white shadow-sm'
                      : 'bg-[#F4F5F7] text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{cat}</span>
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full text-xs font-bold text-[#FF5A00] bg-orange-50 hover:bg-orange-100 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw size={12} /> Reset
              </button>
            )}
          </div>

          {/* Subcategory Pills (Only when a category is selected) */}
          {availableSubCategories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 -mx-1 px-1">
              {availableSubCategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSelectedSubCategory(sub)}
                  className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                    selectedSubCategory === sub
                      ? 'bg-[#FF5A00] text-white border-[#FF5A00]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#FF5A00]/50'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* RESULTS SUMMARY BAR */}
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-slate-600">
            <strong className="text-[#0B132B] font-black">Browse Listings</strong>
            {selectedCategory !== 'All' && (
              <span>
                {' '}
                in <strong className="text-[#0B132B]">{selectedCategory}</strong>
              </span>
            )}
            {selectedLocation !== 'All' && (
              <span>
                {' '}
- <strong className="text-[#0B132B]">{selectedLocation}</strong>
              </span>
            )}
          </p>
        </div>

        {/* Live Ad & Escrow Spotlight Banner */}
        <div className="mb-5">
          <AdBannerSpotlight />
        </div>

        {/* WIDE, HIGH-VISIBILITY PREMIUM PRODUCT GRID */}
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-3xl py-20 px-6 text-center space-y-4 shadow-sm">
            <Package size={52} className="mx-auto text-slate-300" />
            <h3 className="text-2xl font-black text-[#0B132B]">No listings in this category yet</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Be the first to list an item here, or reset filters to browse all active products on Bold.ng.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="bg-[#FF5A00] hover:bg-[#e05000] text-white text-xs font-black uppercase tracking-wider px-6 py-3.5 rounded-xl cursor-pointer transition-colors shadow-md"
            >
              Show All Listings
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-4 gap-y-7">
            {filteredItems.map((item) => {
              const itemId = item.id || item.docId;
              const isSolo = item.sellerType === 'solo';
              const displayLocation = item.area || item.location || 'Nigeria';
              const coverImg =
                (Array.isArray(item.images) && item.images[0]) ||
                item.imageUrl ||
                (item.img?.startsWith('http') ? item.img : '') ||
                '';
              const conditionText = CONDITION_LABELS[item.condition] || item.condition;

              const rawSellerWhatsApp =
                item.whatsapp ||
                item.sellerWhatsapp ||
                item.sellerPhone ||
                item.phone ||
                item.sellerProfile?.whatsapp ||
                '';

              const whatsappUrl = isSolo
                ? buildWhatsAppUrl(
                    rawSellerWhatsApp,
                    `Hello, I saw "${item.title}" on Bold.ng.`
                  )
                : null;

              const isAdLive =
                item.adStatus === 'active' &&
                (!item.adExpiresAt || new Date(item.adExpiresAt) >= new Date());
              const isSponsoredTier =
                (() => {
    const livePromo = isLivePromoItem(item);
    if (livePromo) trackPromoImpression(itemId);
    return livePromo || (isAdLive && (item.adType === 'sponsored' || item.promoTier === 'premium' || item.isPremium));
  })();
              const isPromotedTier =
                isAdLive && !isSponsoredTier && (item.adType === 'ad' || item.promoTier === 'promoted' || item.isPromoted);

              return (
                <article
                  key={itemId}
                  className="group bg-white flex flex-col justify-between"
                >
                  <div>
                    {/* CLEAN AMAZON-STYLE IMAGE FRAME */}
                    <div
                      onClick={() => handleOpenProduct(item, itemId)}
                      className="relative aspect-square w-full bg-[#F6F6F6] rounded-2xl overflow-hidden flex items-center justify-center p-3 cursor-pointer"
                    >
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <Package size={44} className="text-slate-300" />
                      )}

                    </div>

                    {/* CLEAN TITLE, PRICE & LOCATION */}
                    <div className="pt-3.5 space-y-1.5">
                      {(isSponsoredTier || isPromotedTier || conditionText) && (
                        <div className="flex items-center gap-2 min-h-[12px]">
                          {isSponsoredTier && (
                            <span className="text-[9px] leading-none font-medium text-[#FF5A00]/80">
                              Sponsored
                            </span>
                          )}
                          {isPromotedTier && (
                            <span className="text-[9px] leading-none font-medium text-slate-400">
                              Ad
                            </span>
                          )}
                          {!isSponsoredTier && !isPromotedTier && conditionText && (
                            <span className="text-[9px] leading-none font-medium text-slate-500">
                              {conditionText}
                            </span>
                          )}
                        </div>
                      )}
                      <h3
                        onClick={() => handleOpenProduct(item, itemId)}
                        className="text-sm font-bold text-[#0B132B] leading-snug line-clamp-2 min-h-[2.5rem] cursor-pointer group-hover:text-[#FF5A00] transition-colors"
                      >
                        {item.title}
                      </h3>

                      <p className="text-base sm:text-lg font-black text-[#0B132B] tracking-tight">
                        ₦{Number(item.price || 0).toLocaleString('en-NG')}
                      </p>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin size={11} className="text-slate-400 shrink-0" />
                          {displayLocation}
                        </span>
                        {!isSolo && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold shrink-0">
                            <ShieldCheck size={12} /> Escrow
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* SINGLE COMPACT ACTION ROW */}
                  <div className="pt-3 mt-2">
                    {isSolo ? (
                      whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full bg-[#0B132B] hover:bg-[#FF5A00] text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageSquare size={14} /> WhatsApp Seller
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenProduct(item, itemId)}
                          className="w-full bg-[#F4F5F7] hover:bg-slate-200 text-[#0B132B] font-bold py-2.5 rounded-xl text-xs cursor-pointer transition-colors"
                        >
                          Shop now
                        </button>
                      )
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToCart && onAddToCart(item)}
                          className="px-3 py-2.5 bg-[#F4F5F7] hover:bg-slate-200 text-[#0B132B] rounded-xl cursor-pointer transition-colors flex items-center justify-center"
                          title="Add to Basket"
                        >
                          <ShoppingCart size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTriggerCheckout && onTriggerCheckout(item)}
                          className="flex-1 bg-[#FF5A00] hover:bg-[#e05000] text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <ShieldCheck size={14} /> Buy via Escrow
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
