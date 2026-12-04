import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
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

// --- AMAZON-STANDARD MERCHANT CATEGORIES ---
const MERCHANT_CATEGORY_MAP = {
  "Electronics & Computing": ["Smartphones & Tablets", "Laptops & Desktops", "Televisions & Home Theater", "Audio, Headphones & Speakers", "Cameras & Photography", "Gaming Consoles & Accessories", "Smartwatches & Wearables"],
  "Fashion & Apparel": ["Men's Clothing", "Women's Clothing", "Footwear & Sneakers", "Watches, Bags & Luggage", "Jewelry & Accessories", "Kids & Baby Fashion"],
  "Home, Kitchen & Appliances": ["Large Appliances (Fridges, ACs, Washers)", "Small Kitchen Appliances", "Furniture & Home Decor", "Bedding & Bath", "Power, Generators & Solar Systems", "Lighting & Smart Home"],
  "Health, Beauty & Personal Care": ["Skincare & Cosmetics", "Fragrances & Perfumes", "Hair Care & Styling Tools", "Vitamins, Supplements & Wellness", "Personal Grooming Devices"],
  "Supermarket & Groceries": ["Beverages & Drinks", "Packaged & Canned Foods", "Household Cleaning Supplies", "Cooking Oils, Grains & Spices", "Snacks & Confectionery"],
  "Phones & Computing Accessories": ["Chargers, Cables & Power Banks", "Phone Cases & Screen Protectors", "Storage Drives & Memory Cards", "Printers, Scanners & Ink", "Networking & Routers"],
  "Office, School & Books": ["Office Furniture & Supplies", "Stationery & Writing Materials", "Physical Books & Textbooks", "Business & POS Equipment"],
  "Sports, Fitness & Outdoors": ["Gym & Exercise Equipment", "Sportswear & Footwear", "Bicycles & Scooters", "Camping & Outdoor Gear"],
  "Baby, Kids & Toys": ["Diapers & Baby Care", "Strollers, Cribs & Car Seats", "Educational Toys & Games", "Baby Feeding & Formula"],
  "Automotive & Industrial": ["Car Electronics & Dashcams", "Tires, Batteries & Engine Oils", "Genuine Spare Parts", "Power Tools & Hardware"]
};

// --- JIJI-STYLE SOLO SELLER, HANDWORK & SERVICES CATEGORIES ---
const SOLO_CATEGORY_MAP = {
  "Artisans, Handwork & Construction": ["Electricians & House Wiring", "Plumbers & Borehole Technicians", "Painters, Screeding & POP Installers", "Iron Benders, Welders & Fabricators", "Bricklayers, Masons & Tilers", "Carpenters & Furniture Makers", "Aluminum, Glass & Roofing Installers", "AC, Fridge & Appliance Repairers", "Generator Mechanics", "Solar & Inverter Installers"],
  "Auto Services & Roadside Repairs": ["Vulcanizers & Tire Services", "Auto Mechanics (Engine & Gear)", "Auto Electricians (Rewirers)", "Panel Beaters & Auto Painters", "Car Wash & Auto Detailing", "Towing & Roadside Recovery"],
  "Fashion, Tailoring & Thrift (Okirika)": ["Tailors & Bespoke Fashion Designers", "Shoemakers, Cobblers & Leatherworks", "Okirika / Thrift & Fairly Used Clothing", "Men's & Women's Ready-to-Wear", "Fabrics, Ankara, Lace & Aso-Oke", "Bags, Footwear & Wristwatches", "Bead Makers & Jewelry"],
  "Beauty, Grooming & Personal Care": ["Barbing Salons", "Hairdressers, Braiding & Wig Makers", "Makeup Artists (MUA)", "Nail & Lash Technicians", "Skincare, Cosmetics & Perfumes", "Spa, Massage & Wellness"],
  "Education, Schools & Digital Learning": ["Creche, Kindergarten & Nursery Schools", "Primary Schools", "Secondary Schools", "Universities, Polytechnics & Colleges", "Exam Coaching (WAEC, JAMB, NECO, IELTS)", "Home Tutors & Private Lesson Teachers", "Vocational & Skill Acquisition Centers", "Online Tutorials & Video Courses", "E-Books, PDFs & Study Guides"],
  "Food, Catering & Agriculture": ["Local Food Vendors & Bukas", "Event Caterers & Outdoor Cooking", "Bakers, Cakes, Pastries & Small Chops", "Raw Foodstuffs & Bulk Groceries", "Meat, Fish & Frozen Foods", "Poultry, Livestock & Farm Produce", "Palm Oil, Honey & Natural Spices"],
  "Electronics, Phones & Repairs": ["Mobile Phones & Accessories", "Laptops, Desktops & Printers", "Phone & Laptop Repair Technicians", "TVs, Audio & Home Theater", "Video Games & Consoles", "Smartwatches & Gadgets"],
  "Home, Cleaning & Domestic Services": ["Home & Office Furniture", "Kitchen Appliances & Utensils", "Bedding, Curtains & Interior Decor", "Generators & Power Equipment", "Laundry, Dry Cleaning & Ironing", "Home & Office Cleaning Services", "Fumigation & Pest Control"],
  "Vehicles & Automotive Sales": ["Cars (Brand New, Tokunbo & Nigerian Used)", "Motorcycles (Okada) & Tricycles (Keke)", "Buses, Trucks & Heavy Duty", "Auto Spare Parts, Batteries & Engine Oil"],
  "Hotels, Resorts & Hospitality": ["Hotels & Resorts", "Guest Houses & Lodges", "Shortlets & Serviced Apartments", "Event Halls & Banquet Centers", "Lounges, Bars & Restaurants"],
  "Health, Clinics & Pharmacy": ["Clinics & Hospitals", "Pharmacies & Medicine Stores", "Dental & Optical Clinics", "Labs, Diagnostics & Home Care"],
  "Real Estate & Accommodation": ["Houses & Apartments for Rent", "Houses for Sale", "Shortlets & Serviced Apartments", "Land & Plots", "Shops, Offices & Warehouses", "Estate Agents & Property Managers"],
  "Events, Media & Rentals": ["Photographers & Videographers", "DJs, MCs & Live Bands", "Event Planners & Decorators", "Canopy, Chair & Sound Rentals", "Printing Press, Banners & Branding"],
  "Digital, Logistics & Professional Services": ["Web & App Development", "Graphic Design & Video Editing", "Social Media & Digital Marketing", "Freelance Writing, Typing & Business Centers", "Dispatch Riders, Logistics & Haulage", "Legal, Accounting & CAC Registration"]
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

  const [sellerTab, setSellerTab] = useState('all'); // 'all' | 'merchant' | 'solo'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSubCategory, setSelectedSubCategory] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllMobileCats, setShowAllMobileCats] = useState(false);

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
    return ['All', ...Object.keys(activeCategoryMap)];
  }, [activeCategoryMap]);

  const availableSubCategories = useMemo(() => {
    if (selectedCategory === 'All') return [];
    const subs = activeCategoryMap[selectedCategory] || [];
    return subs.length > 0 ? ['All', ...subs] : [];
  }, [activeCategoryMap, selectedCategory]);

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
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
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
      const rank = (x) => (x.promoTier === 'premium' || x.isPremium ? 2 : (x.promoTier === 'promoted' || x.isPromoted ? 1 : 0));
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
    <div className="min-h-screen bg-slate-100 pb-16 overflow-x-hidden">
      {/* PREMIUM MIDNIGHT BLUE HEADER & SEARCH COMMAND CENTER */}
      <div className="bg-[#0B132B] text-white border-b-4 border-[#FF5A00] relative overflow-hidden">
        <div className="absolute -top-24 right-0 w-96 h-96 bg-[#FF5A00]/15 blur-[110px] rounded-full pointer-events-none" />

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <span className="inline-block text-[11px] font-black uppercase tracking-widest text-[#FF5A00] mb-1">
                Verified Commerce - Escrow Protected
              </span>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
                Bold.ng Marketplace
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1">
                Shop escrow-protected merchant stores or connect directly with local solo sellers &amp; services.
              </p>
            </div>

            {cartItems.length > 0 && onViewCart && (
              <button
                type="button"
                onClick={onViewCart}
                className="bg-[#FF5A00] hover:bg-[#e05000] text-white text-sm font-black px-5 py-3 rounded-xl shadow-lg shadow-orange-500/25 flex items-center gap-2 cursor-pointer transition-all"
              >
                <ShoppingCart size={17} />
                View Basket ({cartItems.reduce((s, i) => s + (i.quantity || 1), 0)})
              </button>
            )}
          </div>

          {/* 3-MODE TABS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => handleTabSwitch('all')}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                sellerTab === 'all'
                  ? 'bg-[#FF5A00] border-[#FF5A00] text-white shadow-lg shadow-orange-500/25'
                  : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.09]'
              }`}
            >
              <div className="flex items-center gap-3">
                <SlidersHorizontal size={19} />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider">All Listings</p>
                  <p className="text-[11px] opacity-85">Amazon + Jiji Directory</p>
                </div>
              </div>
              <span className="text-xs font-mono font-black px-2.5 py-1 rounded-lg bg-black/20">
                {counts.all}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('merchant')}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                sellerTab === 'merchant'
                  ? 'bg-white border-white text-[#0B132B] shadow-lg'
                  : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.09]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Store size={19} className={sellerTab === 'merchant' ? 'text-[#FF5A00]' : ''} />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider">Verified Merchants</p>
                  <p className="text-[11px] opacity-80">Escrow Vault Protected</p>
                </div>
              </div>
              <span
                className={`text-xs font-mono font-black px-2.5 py-1 rounded-lg ${
                  sellerTab === 'merchant' ? 'bg-[#0B132B] text-white' : 'bg-black/20'
                }`}
              >
                {counts.merchant}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabSwitch('solo')}
              className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                sellerTab === 'solo'
                  ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/25'
                  : 'bg-white/[0.05] border-white/10 text-slate-200 hover:bg-white/[0.09]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Package size={19} />
                <div>
                  <p className="text-xs font-black uppercase tracking-wider">Solo Sellers &amp; Services</p>
                  <p className="text-[11px] opacity-85">Direct WhatsApp &amp; Call</p>
                </div>
              </div>
              <span className="text-xs font-mono font-black px-2.5 py-1 rounded-lg bg-black/20">
                {counts.solo}
              </span>
            </button>
          </div>

          {/* SEARCH INPUT + LOCATION DROPDOWN */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
            <div className="md:col-span-2 relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search phones, laptops, fashion, tailors, services..."
                className="w-full bg-white text-[#0B132B] placeholder-slate-400 rounded-xl pl-12 pr-4 py-3.5 text-sm font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A00]"
              />
            </div>

            <div className="relative">
              <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#FF5A00] pointer-events-none" />
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full bg-white text-[#0B132B] rounded-xl pl-12 pr-4 py-3.5 text-sm font-bold shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A00] cursor-pointer"
              >
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc === 'All' ? 'All Locations / Hubs' : loc}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT AREA (WIDE 1440PX) */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 space-y-5 sm:space-y-6">
        {/* MOBILE-FIRST AMAZON & JIJI CATEGORY + SUBCATEGORY BAR */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
              <Layers size={14} className="text-[#FF5A00]" /> Categories
            </span>

            <div className="flex items-center gap-2.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-xs font-bold text-[#FF5A00] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowAllMobileCats((prev) => !prev)}
                className="md:hidden text-xs font-black text-[#0B132B] bg-slate-100 hover:bg-slate-200 px-3 py-1 rounded-lg cursor-pointer"
              >
                {showAllMobileCats ? 'Collapse' : 'See All'}
              </button>
            </div>
          </div>

          {/* Mobile: 1-row swipeable strip (or 2-col grid when "See All" is tapped) | Desktop: Full wrap */}
          <div
            className={
              showAllMobileCats
                ? 'grid grid-cols-2 gap-2 md:flex md:flex-wrap'
                : 'flex flex-nowrap overflow-x-auto gap-2 pb-1.5 -mx-1 px-1 md:flex-wrap md:overflow-visible md:pb-0'
            }
          >
            {availableCategories.map((cat) => {
              const count = cat === 'All' ? tabItems.length : categoryCounts[cat] || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategorySelect(cat)}
                  className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between gap-1.5 ${
                    showAllMobileCats ? 'text-left leading-snug' : 'whitespace-nowrap'
                  } ${
                    selectedCategory === cat
                      ? 'bg-[#0B132B] text-white shadow-md'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{cat}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.5 rounded-md shrink-0 ${
                        selectedCategory === cat
                          ? 'bg-[#FF5A00] text-white'
                          : 'bg-white text-[#0B132B]'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Subcategories: Horizontal swipeable strip on mobile, wrapped on desktop */}
          {availableSubCategories.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <span className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                <Tag size={13} className="text-[#FF5A00]" /> {selectedCategory}
              </span>
              <div className="flex flex-nowrap overflow-x-auto gap-2 pb-1.5 -mx-1 px-1 md:flex-wrap md:overflow-visible md:pb-0">
                {availableSubCategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubCategory(sub)}
                    className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                      selectedSubCategory === sub
                        ? 'bg-[#FF5A00] text-white border-[#FF5A00] shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#FF5A00]/40'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RESULTS SUMMARY BAR */}
        <div className="flex items-center justify-between px-1">
          <p className="text-sm text-slate-600">
            Showing <strong className="text-[#0B132B] font-black">{filteredItems.length}</strong>{' '}
            {filteredItems.length === 1 ? 'listing' : 'listings'}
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
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
            {filteredItems.map((item) => {
              const itemId = item.id || item.docId;
              const isSolo = item.sellerType === 'solo';
              const displayLocation = item.area || item.location || 'Nigeria';
              const hasImage = item.img?.startsWith('http');
              const s = item.specifications || {};
              const specBrand = s.brand || item.brand;
              const specRam = s.ram || item.ram;
              const specStorage = s.storage || item.storage;
              const specColor = s.color || item.color;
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

              return (
                <article
                  key={itemId}
                  className="group bg-white border border-slate-200/90 hover:border-[#FF5A00]/50 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div>
                    {/* LARGE, BRIGHT IMAGE STAGE */}
                    <div
                      onClick={() => navigate(`/product/${itemId}`)}
                      className="relative w-full h-40 sm:h-48 bg-slate-50 border-b border-slate-100 overflow-hidden flex items-center justify-center cursor-pointer"
                    >
                      {hasImage ? (
                        <img
                          src={item.img}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <Package size={56} className="text-slate-300" />
                      )}

                      <span
                        className={`absolute top-2 left-2 inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide px-3 py-1.5 rounded-full shadow-sm ${
                          isSolo ? 'bg-blue-600 text-white' : 'bg-[#0B132B] text-white'
                        }`}
                      >
                        {isSolo ? (
                          <>
                            <UserCheck size={13} className="shrink-0" /> <span className="truncate max-w-[140px]">{item.sellerName || item.businessName || 'Bold.ng Seller'}</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={13} className="text-[#FF5A00] shrink-0" /> <span className="truncate max-w-[140px]">{item.sellerName || item.businessName || 'Bold.ng Store'}</span>
                          </>
                        )}
                      </span>

                                            {conditionText && (
                        <span className="absolute top-2 right-2 text-[11px] font-bold px-3 py-1 rounded-full bg-white/95 text-[#0B132B] border border-slate-200 shadow-sm">
                          {conditionText}
                        </span>
                      )}

                      {(item.promoTier === 'premium' || item.isPremium) ? (
                        <span className="absolute bottom-2 left-2 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-400 text-[#0B132B] shadow-md">
                          Sponsored
                        </span>
                      ) : (item.promoTier === 'promoted' || item.isPromoted) ? (
                        <span className="absolute bottom-2 left-2 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#FF5A00] text-white shadow-md">
                          Ad
                        </span>
                      ) : null}
                    </div>

                    {/* CARD DETAILS */}
                    <div className="p-5 sm:p-6 pb-4">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold mb-2">
                        <span className="uppercase tracking-wider text-[#FF5A00] truncate">
                          {item.category || 'General'}
                          {item.subCategory ? ` - ${item.subCategory}` : ''}
                        </span>
                        <span className="flex items-center gap-1 text-slate-500 shrink-0 font-medium">
                          <MapPin size={13} className="text-[#FF5A00]" /> {displayLocation}
                        </span>
                      </div>

                      <h3
                        onClick={() => navigate(`/product/${itemId}`)}
                        className="text-lg font-extrabold text-[#0B132B] leading-snug line-clamp-2 min-h-[3.25rem] cursor-pointer group-hover:text-[#FF5A00] transition-colors"
                      >
                        {item.title}
                      </h3>

                      {(specBrand || specRam || specStorage || specColor) && (
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {specBrand && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                              {specBrand}
                            </span>
                          )}
                          {specRam && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                              {specRam} RAM
                            </span>
                          )}
                          {specStorage && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                              {specStorage}
                            </span>
                          )}
                          {specColor && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                              {specColor}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* PRICE & ACTION FOOTER */}
                  <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Price
                        </p>
                        <p className="text-2xl sm:text-3xl font-black text-[#0B132B] tracking-tight">
                          ₦{Number(item.price || 0).toLocaleString('en-NG')}
                        </p>
                      </div>
                    </div>

                    {/* Clear Read Full Details Button */}
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${itemId}`)}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-[#0B132B] font-black py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <Eye size={15} className="text-[#FF5A00]" /> View Full Product Details
                    </button>

                    {isSolo ? (
                      whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-sm"
                        >
                          <MessageSquare size={16} /> Chat Seller on WhatsApp
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => navigate(`/product/${itemId}`)}
                          className="w-full bg-[#0B132B] hover:bg-slate-800 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                        >
                          <MessageSquare size={16} className="text-[#FF5A00]" /> Contact Seller
                        </button>
                      )
                    ) : (
                      <div className="flex gap-2.5">
                        <button
                          type="button"
                          onClick={() => onAddToCart && onAddToCart(item)}
                          className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-[#0B132B] rounded-xl cursor-pointer transition-colors flex items-center justify-center"
                          title="Add to Basket"
                        >
                          <ShoppingCart size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onTriggerCheckout && onTriggerCheckout(item)}
                          className="flex-1 bg-[#FF5A00] hover:bg-[#e05000] text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-md shadow-orange-500/20"
                        >
                          <ShieldCheck size={16} /> Buy via Escrow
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

